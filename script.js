// Data Simulation
const MAP_CENTER = [21.1458, 79.0882]; // Nagpur coords as base

const busRoutes = [
    { id: 102, name: '102', dest: 'Hingna', color: '#3b82f6' },
    { id: 45, name: '45', dest: 'Airport', color: '#8b5cf6' },
    { id: 27, name: '27', dest: 'Sitabuldi', color: '#ef4444' },
    { id: 12, name: '12', dest: 'Kamptee', color: '#10b981' },
    { id: 55, name: '55', dest: 'Wadi', color: '#f59e0b' },
];

const stops = [
    { id: 'SIT-104', name: 'Sitabuldi Center', lat: 21.1458, lng: 79.0882 },
    { id: 'WAD-201', name: 'Wadi Naka', lat: 21.1500, lng: 79.0500 },
    { id: 'HIN-305', name: 'Hingna T-Point', lat: 21.1100, lng: 79.0200 },
    { id: 'AIR-402', name: 'Nagpur Airport', lat: 21.0900, lng: 79.0550 },
    { id: 'KAM-501', name: 'Kamptee Road', lat: 21.1800, lng: 79.1200 },
];

let buses = Array.from({ length: 15 }, (_, i) => {
    const route = busRoutes[i % busRoutes.length];
    return {
        id: `MH31-B-${1000 + i}`,
        routeId: route.name,
        destination: route.dest,
        lat: MAP_CENTER[0] + (Math.random() - 0.5) * 0.1,
        lng: MAP_CENTER[1] + (Math.random() - 0.5) * 0.1,
        speed: Math.random() * 0.005,
        direction: Math.random() * Math.PI * 2,
        occupancy: Math.floor(Math.random() * 100),
        status: ['Running', 'Running', 'Delayed', 'At Stop'][Math.floor(Math.random() * 4)],
        eta: Math.floor(Math.random() * 30) + 1,
        nextStop: stops[Math.floor(Math.random() * stops.length)].name
    };
});

function getCrowdLevel(occupancy) {
    if (occupancy < 50) return { level: 'Green', text: 'Seats Available', class: 'green' };
    if (occupancy < 85) return { level: 'Yellow', text: 'Moderate Crowd', class: 'yellow' };
    return { level: 'Red', text: 'Fully Packed', class: 'red' };
}

// Maps setup
let passengerMap, adminMap;
let passengerMarkers = {};
let adminMarkers = {};

function initMaps() {
    // Passenger Map
    passengerMap = L.map('passenger-map', { zoomControl: false }).setView(MAP_CENTER, 13);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(passengerMap);

    // Admin Map
    adminMap = L.map('admin-map', { zoomControl: false }).setView(MAP_CENTER, 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(adminMap);

    // Add Stops
    stops.forEach(stop => {
        const icon = L.divIcon({ className: 'stop-marker', iconSize: [12, 12] });
        L.marker([stop.lat, stop.lng], { icon }).addTo(passengerMap).bindPopup(stop.name);
        L.marker([stop.lat, stop.lng], { icon }).addTo(adminMap);
    });

    updateMaps();
}

function updateMaps() {
    buses.forEach(bus => {
        const crowd = getCrowdLevel(bus.occupancy);
        
        // Move buses randomly
        bus.lat += Math.sin(bus.direction) * bus.speed;
        bus.lng += Math.cos(bus.direction) * bus.speed;
        
        // Keep within bounds roughly
        if(Math.abs(bus.lat - MAP_CENTER[0]) > 0.1) bus.direction += Math.PI;
        if(Math.abs(bus.lng - MAP_CENTER[1]) > 0.1) bus.direction += Math.PI;

        const iconHtml = `<div class="custom-bus-marker crowd-${crowd.class}" style="width: 30px; height: 30px; font-size: 11px;">${bus.routeId}</div>`;
        const icon = L.divIcon({ html: iconHtml, className: '', iconSize: [30, 30], iconAnchor: [15, 15] });

        // Passenger Map Marker
        if (passengerMarkers[bus.id]) {
            passengerMarkers[bus.id].setLatLng([bus.lat, bus.lng]).setIcon(icon);
        } else {
            passengerMarkers[bus.id] = L.marker([bus.lat, bus.lng], { icon }).addTo(passengerMap)
                .on('click', () => showBusPanel(bus));
        }

        // Admin Map Marker
        if (adminMarkers[bus.id]) {
            adminMarkers[bus.id].setLatLng([bus.lat, bus.lng]).setIcon(icon);
        } else {
            adminMarkers[bus.id] = L.marker([bus.lat, bus.lng], { icon }).addTo(adminMap);
        }
    });
}

// UI Updates
function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active', 'hidden'));
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
    document.getElementById(`view-${viewId}`).classList.remove('hidden');
    document.getElementById(`view-${viewId}`).classList.add('active');
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Fix map rendering issue on tab switch
    setTimeout(() => {
        if(viewId === 'passenger' && passengerMap) passengerMap.invalidateSize();
        if(viewId === 'admin' && adminMap) adminMap.invalidateSize();
    }, 100);
}

function renderPassengerList() {
    const list = document.getElementById('passenger-buses-list');
    list.innerHTML = buses.map(bus => {
        const crowd = getCrowdLevel(bus.occupancy);
        return `
        <div class="bus-card" onclick="showBusPanel('${bus.id}')">
            <div class="bus-card-header">
                <span class="bus-number">${bus.routeId}</span>
                <span class="bus-eta">${bus.eta} min</span>
            </div>
            <div class="bus-route">To: ${bus.destination}</div>
            <div style="font-size: 0.85rem; color: #94a3b8; margin-top: 5px;">Next Stop: ${bus.nextStop}</div>
            <span class="crowd-indicator ${crowd.class}">
                <div style="width:8px; height:8px; border-radius:50%; background:currentColor"></div>
                ${crowd.text} (${bus.occupancy}%)
            </span>
        </div>
        `;
    }).join('');
}

function showBusPanel(busOrId) {
    const bus = typeof busOrId === 'string' ? buses.find(b => b.id === busOrId) : busOrId;
    if(!bus) return;

    const panel = document.getElementById('passenger-bus-panel');
    const crowd = getCrowdLevel(bus.occupancy);
    
    panel.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
            <div>
                <span style="font-size: 2rem; font-weight: 900">${bus.routeId}</span>
                <span style="color: #94a3b8; margin-left: 10px">${bus.id}</span>
            </div>
            <button onclick="document.getElementById('passenger-bus-panel').classList.add('hidden')" style="background:none; border:none; color:white; font-size:1.5rem; cursor:pointer">&times;</button>
        </div>
        <div style="font-size: 1.2rem; font-weight: 600; margin-bottom: 5px">To: ${bus.destination}</div>
        <div style="color: #94a3b8; margin-bottom: 20px">Next: <strong style="color:white">${bus.nextStop}</strong> in ${Math.floor(bus.eta / 2)} min</div>
        
        <div style="background: rgba(255,255,255,0.05); padding: 15px; border-radius: 12px; margin-bottom: 15px;">
            <div style="display:flex; justify-content:space-between; margin-bottom: 5px;">
                <span>Crowd Density</span>
                <span style="font-weight:bold; color: var(--status-${crowd.class})">${bus.occupancy}%</span>
            </div>
            <div style="width:100%; height:6px; background:#334155; border-radius:3px; overflow:hidden">
                <div style="width:${bus.occupancy}%; height:100%; background: var(--status-${crowd.class})"></div>
            </div>
            <div style="margin-top: 10px; font-size: 0.9rem; color: var(--status-${crowd.class})">${crowd.text}</div>
        </div>
        
        ${bus.occupancy > 80 ? `
        <div style="background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.3); padding: 12px; border-radius: 12px; font-size: 0.9rem;">
            <strong style="color: #60a5fa">💡 AI Suggestion:</strong> Bus ${busRoutes.find(r=>r.name!=bus.routeId).name} arriving in ${bus.eta + 4} mins is currently empty.
        </div>
        ` : ''}
    `;
    panel.classList.remove('hidden');
    passengerMap.flyTo([bus.lat, bus.lng], 15);
}

function renderBusStopDisplay() {
    // Update Time
    const now = new Date();
    document.getElementById('display-time').innerText = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    document.getElementById('display-date').innerText = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    // Filter and sort buses for this stop (mocked by ETA)
    const arriving = [...buses].sort((a, b) => a.eta - b.eta).slice(0, 5);

    document.getElementById('display-table-body').innerHTML = arriving.map(bus => {
        const crowd = getCrowdLevel(bus.occupancy);
        const rowClass = bus.eta <= 2 ? 'imminent' : '';
        const etaText = bus.eta === 0 ? 'Now' : `${bus.eta} min`;
        
        return `
        <tr class="${rowClass}">
            <td><span class="badge badge-bus">${bus.routeId}</span></td>
            <td>${bus.destination}</td>
            <td style="color: ${bus.eta <= 5 ? 'var(--status-yellow)' : 'inherit'}">${etaText}</td>
            <td><span class="badge badge-${crowd.class}">${crowd.level}</span></td>
        </tr>
        `;
    }).join('');
}

function renderAdminDash() {
    const tbody = document.getElementById('admin-fleet-table');
    tbody.innerHTML = buses.slice(0, 8).map(bus => {
        const crowd = getCrowdLevel(bus.occupancy);
        return `
        <tr>
            <td>${bus.id}</td>
            <td><span style="font-weight:bold; background:#1e293b; padding:4px 8px; border-radius:6px;">${bus.routeId}</span> → ${bus.destination}</td>
            <td>${bus.nextStop}</td>
            <td>
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:50px; height:6px; background:#334155; border-radius:3px;">
                        <div style="width:${bus.occupancy}%; height:100%; background:var(--status-${crowd.class}); border-radius:3px;"></div>
                    </div>
                    <span style="color:var(--status-${crowd.class})">${bus.occupancy}%</span>
                </div>
            </td>
            <td><span style="color: ${bus.status==='Running'?'#22c55e':'#eab308'}">${bus.status}</span></td>
            <td>
                ${bus.occupancy > 85 ? '<button class="ai-action-btn">Re-route</button>' : '-'}
            </td>
        </tr>
        `;
    }).join('');

    // AI Alerts
    const alerts = buses.filter(b => b.occupancy > 85).slice(0,2);
    const alertsContainer = document.getElementById('admin-ai-alerts');
    
    if(alerts.length > 0) {
        alertsContainer.innerHTML = alerts.map(bus => `
            <div class="alert-item">
                <p>Route ${bus.routeId} Overcrowded</p>
                <span>Bus ${bus.id} at ${bus.occupancy}% capacity near ${bus.nextStop}. Sending backup unit.</span>
            </div>
        `).join('');
    } else {
        alertsContainer.innerHTML = '<div style="color:#94a3b8; font-size:0.9rem">No active AI alerts. Fleet operating optimally.</div>';
    }
}

function initChart() {
    const ctx = document.getElementById('admin-chart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'],
            datasets: [{
                label: 'Passenger Volume',
                data: [1200, 5000, 2500, 3000, 6500, 1800],
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#10b981'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// Main Loop
document.addEventListener('DOMContentLoaded', () => {
    initMaps();
    initChart();
    
    // Initial renders
    renderPassengerList();
    renderBusStopDisplay();
    renderAdminDash();

    // Simulation Loop
    setInterval(() => {
        // Randomly update buses
        buses.forEach(bus => {
            bus.eta = Math.max(0, bus.eta - Math.floor(Math.random() * 2));
            if(bus.eta === 0) bus.eta = 30; // reset
            
            // Randomly fluctuate occupancy
            bus.occupancy += Math.floor(Math.random() * 11) - 5;
            bus.occupancy = Math.max(0, Math.min(100, bus.occupancy));
        });

        updateMaps();
        renderPassengerList();
        renderBusStopDisplay();
        renderAdminDash();
    }, 3000);
});

/* ================= VOICE ASSIST SYSTEM ================= */

function announceBus(lang) {

    if (!window.speechSynthesis) {
        alert("Voice assist not supported in this browser");
        return;
    }

    speechSynthesis.cancel();

    const voices = speechSynthesis.getVoices();

    let selectedVoice = null;

    if (lang === "en") {
        selectedVoice = voices.find(v => v.lang.includes("en"));
    }

    if (lang === "hi") {
        selectedVoice = voices.find(v => v.lang.includes("hi"));
    }

    if (lang === "mr") {
        selectedVoice = voices.find(v => v.lang.includes("mr"));
    }

    const arrivingBuses = [...buses]
        .sort((a, b) => a.eta - b.eta)
        .slice(0, 2);

    arrivingBuses.forEach((bus, index) => {

        let message = "";

        if (lang === "en") {
            message = `Bus number ${bus.routeId} going to ${bus.destination} will arrive in ${bus.eta} minutes`;
        }

        if (lang === "hi") {
            message = `बस नंबर ${bus.routeId} ${bus.destination} के लिए ${bus.eta} मिनट में आने वाली है`;
        }

        if (lang === "mr") {
            message = `बस क्रमांक ${bus.routeId} ${bus.destination} साठी ${bus.eta} मिनिटांत येणार आहे`;
        }

        const speech = new SpeechSynthesisUtterance(message);

        if (selectedVoice) {
            speech.voice = selectedVoice;
        }

        speech.rate = 0.9;
        speech.pitch = 1;

        setTimeout(() => {
            speechSynthesis.speak(speech);
        }, index * 4000);

    });
}

function updateBusStopCrowd(){

let stops = ["stop1","stop2","stop3","stop4","stop5"]

stops.forEach(id => {

let crowd = Math.floor(Math.random()*120) + 5

document.getElementById(id).innerText = crowd

})

}

setInterval(updateBusStopCrowd,5000)

updateBusStopCrowd()