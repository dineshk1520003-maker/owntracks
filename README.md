
# OwnTracks Fleet Tracker — Avinashi & Cheyur 🚚

## 📍 Map Location
Centered on **Avinashi ↔ Cheyur**, Tiruppur District, Tamil Nadu.

Demo routes cover:
- Avinashi Town → Bus Stand → East Car Street → Mangalam Road → Cheyur Junction → Cheyur Village
- Cheyur → Kilakulam → Salaipalayam → Sinthamani Palayam → back

---

## 🚀 Run பண்ண

### Backend
```bash
cd server
npm install
node server.js
```

### React
```bash
cd client
npm install
npm start
```

---

## 📱 OwnTracks Phone Setup

| Setting   | Value |
|-----------|-------|
| Mode      | **HTTP** |
| URL       | `http://192.168.x.x:3001/api/location` |
| Device ID | `VAN-001` |

> CMD → `ipconfig` → IPv4 Address எடுங்க

---

## ✅ Features
- Demo mode — Avinashi-Cheyur route simulation
- Real mode — OwnTracks connect ஆனா உடனே live tracking
- Multiple vans support
- Dashed trail, pulse animation, battery & speed display
