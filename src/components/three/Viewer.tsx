"use client";

import dynamic from "next/dynamic";

// three.js needs the browser, so the scene loads on the client only.
const Viewer = dynamic(() => import("./BuildingScene"), {
  ssr: false,
  loading: () => <div className="viewer3d viewer-loading">Loading 3D model…</div>,
});

export default Viewer;
export type { CameraMode, Vision, Layers, ViewerProps } from "./BuildingScene";
