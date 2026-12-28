# CMHC Hall

Walkable 3D study hall for the Northern Arizona University MA in Clinical Mental Health Counseling.

Built with React, TanStack Start, and React Three Fiber. Desktop modes are cinematic, orbit, and first-person (WASD). The WebXR path supports controller rays, thumbstick locomotion, teleport, and an in-headset course board.

## For other models

- Materials (PDFs, videos, notes) live in the browser via IndexedDB. A fresh visit starts with empty shelves.
- The hall is the product. Course lecterns, the floor, the sign, and the table are clickable and walk you there.
- Headset mode needs a real WebXR device and a secure context.

## Run

```bash
npm install
npm run dev
```

The dev server binds `0.0.0.0:8080`.
