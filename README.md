# Lightweight3D V1.0

A lightweight Blender-inspired 3D editor built with Electron and Three.js.

## Requirements
- Node.js 20 or newer
- npm

## Run locally
```bash
npm install
npm start
```

## Build Windows installer
On Windows:
```bash
npm install
npm run dist
```
The installer will be created in `dist/`.

## Build with GitHub Actions
1. Upload the complete project folder to a GitHub repository, including `.github/workflows/build.yml`.
2. Open the repository's Actions tab.
3. Select **Build Lightweight3D for Windows**.
4. Choose **Run workflow** if available, or push a commit to trigger the workflow.
5. Open the completed run and download the `Lightweight3D-Windows-Installer` artifact.

## Current V1.0 features
- Three.js 3D viewport, grid, axes and lights
- Orbit, pan and zoom camera controls
- Cube, sphere, cylinder, cone, plane and torus primitives
- Object selection and Outliner
- Move, rotate and scale gizmos
- Numeric transform and color properties
- Duplicate and delete
- JSON-based `.l3d` project save/open
- Basic wireframe display

## Limitations
This is an initial V1.0 foundation, not a full Blender replacement. Edit Mode, mesh extrusion/inset, GLB/OBJ import/export, materials systems and advanced undo history are planned for later versions.

## Project structure
```text
Lightweight3D-V1/
├── .github/workflows/build.yml
├── src/renderer.js
├── src/style.css
├── index.html
├── main.cjs
├── preload.cjs
├── package.json
└── README.md
```
