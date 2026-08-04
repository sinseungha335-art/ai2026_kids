// Global State
let allData = [];
let filteredData = [];
let map = null;
let markerClusterGroup = null;
let selectedTypes = new Set();
let selectedCctv = 'ALL'; // 'ALL', 'Y', 'N'
let searchQuery = '';

// Custom SVG Pins
const createSvgPin = (colorHex) => {
    return `<svg class="custom-pin-svg" width="30" height="42" viewBox="0 0 30 42" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M15 0C6.71573 0 0 6.71573 0 15C0 26.25 15 42 15 42C15 42 30 26.25 30 15C30 6.71573 23.2843 0 15 0Z" fill="${colorHex}"/>
        <circle cx="15" cy="14" r="6" fill="#FFFFFF"/>
        <circle cx="15" cy="14" r="3.5" fill="${colorHex}"/>
    </svg>`;
};

const bluePinIcon = L.divIcon({
    html: createSvgPin('#2563eb'),
    className: 'custom-pin-icon',
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -38]
});

const redPinIcon = L.divIcon({
    html: createSvgPin('#ef4444'),
    className: 'custom-pin-icon',
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -38]
});

// Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
    initMap();
    setupEventListeners();
    await loadData();
});

// 1. Initialize Leaflet Map
function initMap() {
    // Center of South Korea
    map = L.map('map', {
        center: [36.35, 127.8],
        zoom: 7.5,
        zoomControl: false
    });

    // Add Zoom Control to Top Right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // CartoDB Positron / OSM Tile Layer (Clean modern tile)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
    }).addTo(map);

    // Initialize MarkerClusterGroup
    markerClusterGroup = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 60,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        disableClusteringAtZoom: 17
    });

    map.addLayer(markerClusterGroup);
}

// 2. Fetch and Load JSON Data
async function loadData() {
    try {
        if (window.KIDS_DATA && Array.isArray(window.KIDS_DATA)) {
            allData = window.KIDS_DATA;
        } else {
            const response = await fetch('data.json');
            if (!response.ok) throw new Error('Data load failed');
            allData = await response.json();
        }
        
        // Extract unique facility types
        const typesMap = new Map();
        allData.forEach(item => {
            const type = item.type || '기타';
            typesMap.set(type, (typesMap.get(type) || 0) + 1);
        });

        // Initialize selectedTypes with all available types
        selectedTypes = new Set(typesMap.keys());

        // Render Facility Type Checkboxes
        renderFacilityTypes(typesMap);

        // Apply Initial Filter and Render Markers
        applyFilters();

    } catch (err) {
        console.error('Error loading data:', err);
        alert('데이터를 로드하는 중 오류가 발생했습니다.');
    }
}

// 3. Render Facility Type Checkbox List
function renderFacilityTypes(typesMap) {
    const listContainer = document.getElementById('facilityTypeList');
    listContainer.innerHTML = '';

    // Sort by count descending
    const sortedTypes = Array.from(typesMap.entries()).sort((a, b) => b[1] - a[1]);

    sortedTypes.forEach(([type, count]) => {
        const itemEl = document.createElement('div');
        itemEl.className = 'facility-item';
        
        itemEl.innerHTML = `
            <label>
                <input type="checkbox" value="${type}" checked>
                <span>${type}</span>
            </label>
            <span class="type-count-badge">${count.toLocaleString()}</span>
        `;

        const checkbox = itemEl.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                selectedTypes.add(type);
            } else {
                selectedTypes.delete(type);
            }
            applyFilters();
        });

        listContainer.appendChild(itemEl);
    });
}

// 4. Filtering Logic Engine
function applyFilters() {
    const searchLower = searchQuery.trim().toLowerCase();

    filteredData = allData.filter(item => {
        // CCTV filter
        if (selectedCctv !== 'ALL' && item.cctv !== selectedCctv) {
            return false;
        }

        // Facility type filter
        const type = item.type || '기타';
        if (!selectedTypes.has(type)) {
            return false;
        }

        // Search query filter (Name or Address)
        if (searchLower) {
            const nameMatch = item.name && item.name.toLowerCase().includes(searchLower);
            const addrMatch = item.address && item.address.toLowerCase().includes(searchLower);
            if (!nameMatch && !addrMatch) return false;
        }

        return true;
    });

    updateStats();
    renderMarkers();
}

// 5. Render Markers on Map
function renderMarkers() {
    markerClusterGroup.clearLayers();

    const markers = [];

    filteredData.forEach(item => {
        if (!item.lat || !item.lng) return;

        // Requirement #2: CCTV Y = Blue, CCTV N = Red
        const icon = item.cctv === 'Y' ? bluePinIcon : redPinIcon;

        const marker = L.marker([item.lat, item.lng], { icon });

        // Requirement #4: Popup containing 대상시설명, 주소, 보호구역도로폭, 관할경찰서명
        const popupContent = `
            <div class="popup-card">
                <div class="popup-header">
                    <span class="popup-type-tag">${escapeHtml(item.type || '보호구역')}</span>
                    <h3 class="popup-title">${escapeHtml(item.name || '어린이보호구역')}</h3>
                </div>
                <div class="popup-body">
                    <div class="popup-row">
                        <span class="popup-label">📍 주소</span>
                        <span class="popup-value">${escapeHtml(item.address || '정보 없음')}</span>
                    </div>
                    <div class="popup-row">
                        <span class="popup-label">📏 보호구역 도로폭</span>
                        <span class="popup-value">${escapeHtml(item.width || '정보 없음')}</span>
                    </div>
                    <div class="popup-row">
                        <span class="popup-label">👮 관할 경찰서명</span>
                        <span class="popup-value">${escapeHtml(item.police || '정보 없음')}</span>
                    </div>
                    <div class="popup-badge-row">
                        <span class="cctv-badge ${item.cctv === 'Y' ? 'cctv-badge-y' : 'cctv-badge-n'}">
                            ${item.cctv === 'Y' ? '🔵 CCTV 설치 (' + (item.cctvCount || '1') + '대)' : '🔴 CCTV 미설치'}
                        </span>
                    </div>
                </div>
            </div>
        `;

        marker.bindPopup(popupContent, { maxWidth: 300 });
        markers.push(marker);
    });

    markerClusterGroup.addLayers(markers);
}

// 6. Update Summary Statistics UI
function updateStats() {
    let yCount = 0;
    let nCount = 0;

    filteredData.forEach(item => {
        if (item.cctv === 'Y') yCount++;
        else nCount++;
    });

    const total = filteredData.length;

    document.getElementById('statTotal').innerText = total.toLocaleString();
    document.getElementById('statCctvY').innerText = yCount.toLocaleString();
    document.getElementById('statCctvN').innerText = nCount.toLocaleString();

    const yPct = total > 0 ? ((yCount / total) * 100).toFixed(1) : '0';
    const nPct = total > 0 ? ((nCount / total) * 100).toFixed(1) : '0';

    document.getElementById('statCctvYPct').innerText = `${yPct}%`;
    document.getElementById('statCctvNPct').innerText = `${nPct}%`;

    document.getElementById('countAll').innerText = total.toLocaleString();
    document.getElementById('countY').innerText = yCount.toLocaleString();
    document.getElementById('countN').innerText = nCount.toLocaleString();
}

// 7. Event Listeners Setup
function setupEventListeners() {
    // CCTV Radio Filters
    const radioInputs = document.querySelectorAll('input[name="cctvFilter"]');
    radioInputs.forEach(radio => {
        radio.addEventListener('change', (e) => {
            selectedCctv = e.target.value;
            
            // Update Chip UI active states
            document.querySelectorAll('.radio-chip').forEach(chip => chip.classList.remove('active'));
            if (selectedCctv === 'ALL') document.getElementById('chipAll').classList.add('active');
            else if (selectedCctv === 'Y') document.getElementById('chipY').classList.add('active');
            else if (selectedCctv === 'N') document.getElementById('chipN').classList.add('active');

            applyFilters();
        });
    });

    // Search Input with Debounce
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 250);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        applyFilters();
    });

    // Select All / Deselect All Facility Types
    document.getElementById('selectAllTypesBtn').addEventListener('click', () => {
        document.querySelectorAll('#facilityTypeList input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            selectedTypes.add(cb.value);
        });
        applyFilters();
    });

    document.getElementById('deselectAllTypesBtn').addEventListener('click', () => {
        document.querySelectorAll('#facilityTypeList input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            selectedTypes.delete(cb.value);
        });
        applyFilters();
    });

    // Reset Filters Button
    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
        // Reset CCTV radio
        selectedCctv = 'ALL';
        const allRadio = document.querySelector('input[name="cctvFilter"][value="ALL"]');
        if (allRadio) allRadio.checked = true;
        document.querySelectorAll('.radio-chip').forEach(chip => chip.classList.remove('active'));
        document.getElementById('chipAll').classList.add('active');

        // Reset search
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';

        // Select all facility types
        document.querySelectorAll('#facilityTypeList input[type="checkbox"]').forEach(cb => {
            cb.checked = true;
            selectedTypes.add(cb.value);
        });

        applyFilters();
    });

    // Sidebar Toggle for Mobile & Desktop
    const sidebar = document.getElementById('sidebar');
    const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
    const mobileToggleBtn = document.getElementById('mobileToggleBtn');

    sidebarToggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
    });

    mobileToggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
    });
}

// Utility: HTML Escaper
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
