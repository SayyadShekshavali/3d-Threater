# 3D Theatre Seat Experience

An interactive, 3D-first cinema seat selection app built with React Three Fiber, Three.js, Drei, and Zustand.

Instead of guessing sightlines from a flat 2D grid, the experience opens directly inside an elevated isometric 3D auditorium. You can orbit around the hall, inspect individual seats, pick multiple seats directly in 3D space, and glide smoothly down to exact seated eye height to check how the screen actually looks from each chair.

---

## What It Does

### 1. Elevated 3D Bird's-Eye Auditorium (Default View)
- Launches straight into a full-viewport WebGL auditorium (`fov: 38°`) showing the curved screen, stepped stadium seating, marble walkways, and tiered sections at a glance.
- Supports smooth orbit rotation, scroll zoom, and pan, plus a dynamic architectural cutaway that automatically hides whichever outer wall or ceiling sits between the camera and the seats.

### 2. First-Person Seated Sightline Preview
- Clicking any available 3D seat smoothly animates the camera from the overhead view down to realistic seated eye height (`1.16m` above standard/premier risers, `1.24m` for VIP recliners), aimed directly at the curved screen center.
- While seated, you can drag to look around the auditorium from your chair, and all surrounding HUD clutter hides automatically—leaving only the **Seat view** switcher and **Back to 3D Overview** button.

### 3. Multi-Seat Perspective Switching
- Select multiple seats across any row or tier and jump smoothly between their first-person viewpoints using the floating **Seat view** bar (`A5 | A6 | A7`), or return to **Overview** at any time to keep picking seats.

### 4. Camera Modes & Lighting
- **Overview** — Constrained bird's-eye architectural view for fast row and section selection.
- **Explore** — Unrestricted 3D movement anywhere inside the auditorium.
- **My seat** — Eye-level perspective anchored to the active seat with natural head-look rotation.
- **Lights on / Lights off** — Smoothly transitions between lit auditorium house lights and a darkened screening atmosphere driven by screen bounce light.

---

## Auditorium Layout & 3D Architecture

Every seat, riser, aisle, and camera target shares a single metric coordinate system in `src/theatre/layout.ts` (`1 unit = 1 meter`, **176 seats** across **12 rows** `A`–`L`):

| Section | Rows | Seats / Row | Price | Visual & Ergonomic Profile |
| :--- | :--- | :--- | :--- | :--- |
| **Standard** | `A`–`D` | 16 (3 · 10 · 3) | $14 | Slate-indigo quilted upholstery with tailored blue woven seat covers |
| **Premier** | `E`–`H` | 16 (3 · 10 · 3) | $20 | Acoustic sweet-spot center behind the cross-aisle glass balustrade; satin rose-burgundy covers |
| **VIP Royal** | `I`–`L` | 12 (2 · 8 · 2) | $28 | Elevated upper terrace behind a brass parapet; wider recliners with champagne silk-leather covers |

### Procedural 3D Rendering Details
- **Instanced Multi-Part Seating (`src/components/three/InstancedSeats.tsx`)** — All 176 seats render across 6 synchronized `InstancedMesh` layers (pedestals, diamond-quilted cushions, backrests, tailored fitted seat covers & bolsters, armrests with cupholders, and status piping) with direct 3D raycast picking and drag-threshold filtering (`e.delta <= 5`) so orbiting never triggers accidental clicks.
- **Architectural Environment (`src/components/three/AuditoriumEnvironment.tsx`)** — Procedural Art-Deco woven carpet risers, clearcoated Nero Marquina marble aisle runners, champagne-brass step nosings, walnut acoustic wall slats, rear projection booth, and coffered ceiling coves.
- **Curved Cinema Screen (`src/components/three/CinemaScreen.tsx`)** — `18.4m × 8.2m` concave screen (`34m` curve radius) displaying a procedural high-contrast monochrome movie poster (*Horizon of Glass*) with subtle projector luminance bounce onto the stage and front rows.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite 8**
- **Three.js** + **React Three Fiber** (`@react-three/fiber`) + **Drei** (`@react-three/drei`)
- **Zustand** (`zustand`) for seat selection, active perspectives, lighting state, and camera modes
- **Lucide React** (`lucide-react`) for crisp minimal HUD icons

---

## Project Structure

```text
├── index.html
├── package.json
└── src/
    ├── App.tsx                                  # Full-viewport 3D canvas + HUD entry
    ├── index.css                                # Minimal spatial UI styling
    ├── store/
    │   └── useTheatreStore.ts                   # Zustand store for seats, camera modes & lighting
    ├── theatre/
    │   └── layout.ts                            # Shared 3D coordinate system, risers & sightline math
    └── components/
        ├── hud/
        │   └── TheatreHUD.tsx                   # Floating inspector, Seat view bar & reservation card
        └── three/
            ├── TheatreScene.tsx                 # R3F Canvas, ACES tone mapping & lighting rig
            ├── AuditoriumEnvironment.tsx        # Tiered risers, marble aisles, walls & cutaway shell
            ├── CinemaScreen.tsx                 # Curved screen, monochrome poster & bounce lights
            ├── InstancedSeats.tsx               # 6-layer instanced seats & 3D selection beacons
            └── CameraRig.tsx                    # Damped transitions across Overview, Explore & My seat
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Type-check and build for production
npm run build

# Run linter
npm run lint
```
