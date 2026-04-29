import { useState, useEffect, useRef } from "react";

const ROUTES = {
  "VAN-001": {
    name: "Alpha", driver: "உங்கள் Van", color: "#00ff88",
    points: [
      { lat: 11.1914, lng: 77.2689, label: "Avinashi Town" },
      { lat: 11.1935, lng: 77.2720, label: "Avinashi Bus Stand" },
      { lat: 11.1960, lng: 77.2755, label: "East Car Street" },
      { lat: 11.1985, lng: 77.2790, label: "Mangalam Road" },
      { lat: 11.2010, lng: 77.2830, label: "Avinashi - Cheyur Road" },
      { lat: 11.2040, lng: 77.2870, label: "Cheyur Junction" },
      { lat: 11.2065, lng: 77.2900, label: "Cheyur Village" },
      { lat: 11.2080, lng: 77.2870, label: "Cheyur North" },
      { lat: 11.2060, lng: 77.2830, label: "Gobi Road Link" },
      { lat: 11.2030, lng: 77.2790, label: "SH-15A" },
      { lat: 11.2000, lng: 77.2750, label: "Sevur Road" },
      { lat: 11.1970, lng: 77.2715, label: "Puliampatty Road" },
      { lat: 11.1940, lng: 77.2680, label: "Old Bus Stand" },
      { lat: 11.1914, lng: 77.2689, label: "Avinashi Town" },
    ],
  },
  "VAN-002": {
    name: "Beta", driver: "Driver 2", color: "#ff6b35",
    points: [
      { lat: 11.2065, lng: 77.2900, label: "Cheyur" },
      { lat: 11.2050, lng: 77.2940, label: "Cheyur East" },
      { lat: 11.2030, lng: 77.2980, label: "Kilakulam" },
      { lat: 11.2010, lng: 77.3010, label: "Salaipalayam" },
      { lat: 11.1990, lng: 77.2980, label: "Sinthamani Palayam" },
      { lat: 11.2000, lng: 77.2940, label: "Polanaicken Palayam" },
      { lat: 11.2030, lng: 77.2910, label: "Vaiyapuri Gounden Pudur" },
      { lat: 11.2065, lng: 77.2900, label: "Cheyur" },
    ],
  },
};

function lerp(a, b, t) {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}
function randSpeed() { return (Math.random() * 30 + 20).toFixed(0); }
function randBatt()  { return Math.floor(Math.random() * 40 + 55); }

const VAN_IDS = Object.keys(ROUTES);

export default function OwnTracksMap() {
  const mapRef        = useRef(null);
  const leafletMapRef = useRef(null);
  const markersRef    = useRef({});
  const trailsRef     = useRef({});
  const leafletReady  = useRef(false);
  const animRef       = useRef(null);

  const [demoVans, setDemoVans] = useState(() =>
    VAN_IDS.map((id, i) => ({
      id, ...ROUTES[id],
      routeIdx: 0,
      progress: i * 0.4,
      lat:   ROUTES[id].points[0].lat,
      lng:   ROUTES[id].points[0].lng,
      label: ROUTES[id].points[0].label,
      speed: randSpeed(),
      battery: randBatt(),
      trail: [],
    }))
  );

  const [selected,    setSelected]    = useState("VAN-001");
  const [mapLoaded,   setMapLoaded]   = useState(false);
  const [updateCount, setUpdateCount] = useState(0);
  const [time,        setTime]        = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (leafletReady.current) return;
    leafletReady.current = true;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    js.onload = () => setMapLoaded(true);
    document.head.appendChild(js);
  }, []);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current || leafletMapRef.current) return;
    const L = window.L;
    const map = L.map(mapRef.current, { center: [11.2000, 77.2800], zoom: 14, zoomControl: false });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "© Esri", maxZoom: 19,
    }).addTo(map);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png", {
      attribution: "", maxZoom: 19, opacity: 0.85,
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    leafletMapRef.current = map;
    [
      { lat: 11.1914, lng: 77.2689, label: "📍 Avinashi", color: "#00ff88" },
      { lat: 11.2065, lng: 77.2900, label: "📍 Cheyur",   color: "#38bdf8" },
    ].forEach(({ lat, lng, label, color }) => {
      L.marker([lat, lng], {
        icon: L.divIcon({
          className: "",
          html: `<div style="background:rgba(0,0,0,0.75);border:1px solid ${color}55;color:${color};font-size:10px;font-family:monospace;font-weight:700;padding:3px 9px;border-radius:12px;white-space:nowrap;">${label}</div>`,
          iconAnchor: [30, 10],
        }),
      }).addTo(map);
    });
  }, [mapLoaded]);

  useEffect(() => {
    let last = null;
    const SPEED = 0.005;
    function tick(ts) {
      if (!last) last = ts;
      const dt = (ts - last) / 1000;
      last = ts;
      setDemoVans((prev) =>
        prev.map((v) => {
          const pts = ROUTES[v.id].points;
          let { routeIdx, progress } = v;
          progress += SPEED * dt * 60;
          if (progress >= 1) { progress = 0; routeIdx = (routeIdx + 1) % pts.length; }
          const from  = pts[routeIdx];
          const to    = pts[(routeIdx + 1) % pts.length];
          const pos   = lerp(from, to, progress);
          const trail = [...v.trail, [pos.lat, pos.lng]].slice(-60);
          return { ...v, routeIdx, progress, lat: pos.lat, lng: pos.lng, label: from.label, trail,
            speed:   progress < 0.01 ? randSpeed() : v.speed,
            battery: progress < 0.01 ? randBatt()  : v.battery,
          };
        })
      );
      setUpdateCount((c) => c + 1);
      animRef.current = requestAnimationFrame(tick);
    }
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  useEffect(() => {
    if (!mapLoaded || !leafletMapRef.current) return;
    const L = window.L;
    const map = leafletMapRef.current;
    demoVans.forEach((v) => {
      if (!markersRef.current[v.id]) {
        const icon = L.divIcon({
          className: "",
          html: `<div style="position:relative;width:42px;height:42px;"><div style="position:absolute;inset:0;border-radius:50%;border:2px solid ${v.color};animation:ripple 2s ease-out infinite;opacity:0;"></div><div style="position:absolute;inset:7px;border-radius:50%;background:${v.color};border:2.5px solid #fff;box-shadow:0 0 14px ${v.color};display:flex;align-items:center;justify-content:center;font-size:14px;">🚚</div></div>`,
          iconSize: [42, 42], iconAnchor: [21, 21],
        });
        markersRef.current[v.id] = L.marker([v.lat, v.lng], { icon }).addTo(map)
          .bindPopup(`<div style="font-family:monospace;font-size:11px;line-height:1.9;"><b style="color:${v.color}">${v.id}</b><br>📍 ${v.label}<br>🚀 ${v.speed} km/h · 🔋 ${v.battery}%</div>`);
        trailsRef.current[v.id] = L.polyline([], { color: v.color, weight: 3, opacity: 0.65, dashArray: "5 8" }).addTo(map);
      } else {
        markersRef.current[v.id].setLatLng([v.lat, v.lng]);
        markersRef.current[v.id].getPopup()?.setContent(`<div style="font-family:monospace;font-size:11px;line-height:1.9;"><b style="color:${v.color}">${v.id}</b><br>📍 ${v.label}<br>🚀 ${v.speed} km/h · 🔋 ${v.battery}%</div>`);
      }
      trailsRef.current[v.id]?.setLatLngs(v.trail);
    });
    const sel = demoVans.find((x) => x.id === selected);
    if (sel) leafletMapRef.current.panTo([sel.lat, sel.lng], { animate: true });
  }, [demoVans, mapLoaded, selected]);

  const selVan = demoVans.find((x) => x.id === selected);

  return (
    <div style={{ fontFamily:"'IBM Plex Mono','Courier New',monospace", background:"#060610", height:"100vh", display:"flex", flexDirection:"column", overflow:"hidden", color:"#cbd5e1" }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&display=swap" rel="stylesheet" />
      <style>{`
        @keyframes ripple{0%{transform:scale(.8);opacity:.7}100%{transform:scale(2.6);opacity:0}}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:.15}}
        .vc{transition:all .18s;cursor:pointer;}.vc:hover{transform:translateX(3px);}
        .leaflet-container{background:#1a2a1a!important;}
        .leaflet-popup-content-wrapper{background:#0f172a!important;color:#e2e8f0!important;border:1px solid #1e293b!important;border-radius:8px!important;}
        .leaflet-popup-tip{background:#0f172a!important;}
        .leaflet-control-zoom a{background:rgba(10,10,20,.85)!important;color:#94a3b8!important;border-color:#334155!important;}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1e293b;border-radius:4px}
      `}</style>

      <div style={{ height:52,flexShrink:0,background:"linear-gradient(90deg,#07071a,#0c0c20)",borderBottom:"1px solid rgba(255,255,255,0.06)",display:"flex",alignItems:"center",padding:"0 18px",justifyContent:"space-between" }}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:34,height:34,borderRadius:9,background:"linear-gradient(135deg,#00ff88,#00b860)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>🚚</div>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:"#fff",letterSpacing:2.5}}>OWNTRACKS <span style={{color:"#00ff88"}}>V1</span></div>
            <div style={{fontSize:8.5,color:"#334155",letterSpacing:3}}>🛰️ SATELLITE · AVINASHI · CHEYUR</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <div style={{display:"flex",alignItems:"center",gap:6,background:"rgba(251,191,36,.07)",border:"1px solid rgba(251,191,36,.25)",borderRadius:20,padding:"4px 10px"}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:"#fbbf24",boxShadow:"0 0 7px #fbbf24",animation:"blink 1.4s infinite"}}/>
            <span style={{fontSize:10,color:"#fbbf24"}}>DEMO MODE</span>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:12,color:"#fff",fontWeight:600}}>{time}</div>
            <div style={{fontSize:8.5,color:"#334155"}}>{demoVans.length} VANS · {updateCount} FRAMES</div>
          </div>
        </div>
      </div>

      <div style={{display:"flex",flex:1,overflow:"hidden"}}>
        <div style={{width:255,flexShrink:0,background:"rgba(7,7,20,0.97)",borderRight:"1px solid rgba(255,255,255,0.04)",display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"10px 14px 5px",fontSize:9,color:"#2d3f55",letterSpacing:3}}>◈ FLEET UNITS</div>
          <div style={{flex:1,overflowY:"auto",padding:"4px 10px",display:"flex",flexDirection:"column",gap:7}}>
            {demoVans.map((v) => (
              <div key={v.id} className="vc" onClick={() => setSelected(v.id)} style={{background:selected===v.id?"rgba(255,255,255,.05)":"rgba(255,255,255,.02)",border:`1px solid ${selected===v.id?v.color+"55":"rgba(255,255,255,.05)"}`,borderLeft:`3px solid ${selected===v.id?v.color:"rgba(255,255,255,.05)"}`,borderRadius:8,padding:"10px 12px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:7}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:v.color,boxShadow:`0 0 7px ${v.color}`}}/>
                    <span style={{fontSize:11,fontWeight:700,color:v.color}}>{v.id}</span>
                  </div>
                  <span style={{fontSize:9,padding:"2px 7px",borderRadius:10,background:"rgba(251,191,36,.08)",color:"#fbbf24",border:"1px solid rgba(251,191,36,.2)"}}>● DEMO</span>
                </div>
                <div style={{fontSize:10,color:"#94a3b8",marginBottom:3}}>👤 {v.driver}</div>
                <div style={{fontSize:10,color:"#64748b",marginBottom:5}}>📍 {v.label}</div>
                <div style={{display:"flex",gap:6}}>
                  {[{l:"KM/H",val:v.speed},{l:"BATT",val:v.battery+"%"}].map(({l,val})=>(
                    <div key={l} style={{flex:1,background:"rgba(255,255,255,.03)",borderRadius:5,padding:"4px 5px",textAlign:"center"}}>
                      <div style={{fontSize:12,fontWeight:600,color:"#e2e8f0"}}>{val}</div>
                      <div style={{fontSize:7.5,color:"#334155",marginTop:1}}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {selVan && (
            <div style={{borderTop:"1px solid rgba(255,255,255,.05)",padding:"10px 14px",background:"rgba(0,0,0,.35)",flexShrink:0}}>
              <div style={{fontSize:8.5,color:"#2d3f55",letterSpacing:3,marginBottom:8}}>◈ FOCUS · {selVan.id}</div>
              {[["Area",selVan.label],["Latitude",selVan.lat.toFixed(6)],["Longitude",selVan.lng.toFixed(6)],["Speed",selVan.speed+" km/h"],["Battery",selVan.battery+"%"],["Map","🛰️ Satellite"]].map(([k,val])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",fontSize:9.5,marginBottom:4}}>
                  <span style={{color:"#334155"}}>{k}</span>
                  <span style={{color:"#94a3b8",maxWidth:130,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{val}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{flex:1,position:"relative"}}>
          <div ref={mapRef} style={{width:"100%",height:"100%"}}/>
          {!mapLoaded && (
            <div style={{position:"absolute",inset:0,background:"#060610",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
              <div style={{fontSize:44}}>🛰️</div>
              <div style={{fontSize:11,color:"#00ff88",letterSpacing:5,animation:"blink 1s infinite"}}>LOADING SATELLITE...</div>
            </div>
          )}
          <div style={{position:"absolute",top:12,left:12,zIndex:999,background:"rgba(6,6,16,.85)",border:"1px solid rgba(251,191,36,.2)",backdropFilter:"blur(10px)",borderRadius:8,padding:"6px 13px",display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:13}}>🛰️</span>
            <span style={{fontSize:9.5,color:"#fbbf24",letterSpacing:1.5}}>SATELLITE · Avinashi–Cheyur</span>
          </div>
          {selVan && (
            <div style={{position:"absolute",bottom:16,right:16,zIndex:999,background:"rgba(6,6,16,.92)",border:`1px solid ${selVan.color}45`,backdropFilter:"blur(10px)",borderRadius:8,padding:"9px 15px"}}>
              <div style={{fontSize:10,fontWeight:700,color:selVan.color,marginBottom:4}}>{selVan.id} · {selVan.name}</div>
              <div style={{fontSize:10,color:"#64748b"}}>{selVan.lat.toFixed(6)}, {selVan.lng.toFixed(6)}</div>
              <div style={{fontSize:10,color:"#475569",marginTop:2}}>📍 {selVan.label} · {selVan.speed} km/h</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
