import * as THREE from 'three';

export interface HolographicRig {
  group: THREE.Group;
  leftWall: THREE.Mesh;
  rightWall: THREE.Mesh;
  updateRightPane: (lines: string[], isHighlighted?: boolean) => void;
  redrawLeftPane: () => void;
  updateVisibilityForCamera: (camera: THREE.Camera) => void;
  dispose: () => void;
}

// Bookish antique-gold & archival folio ruling palette
const GOLD_BORDER = '#D8B16A';
const PARCHMENT_TEXT = '#F3E7CF';
const GOLD_SUBTEXT = '#DEC086';
const AMBER_HIGHLIGHT = '#F0A862';
const GRID_LINE = 'rgba(222, 192, 134, 0.22)';
const CELL_SIZE_M = 0.34;

function drawBookishGridAndFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cols: number,
  rows: number
) {
  ctx.clearRect(0, 0, w, h);

  // Subtle warm archival parchment-tint wash (stronger near top, fading softly toward snow)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0.0, 'rgba(216, 177, 106, 0.11)');
  bgGrad.addColorStop(0.55, 'rgba(216, 177, 106, 0.045)');
  bgGrad.addColorStop(1.0, 'rgba(216, 177, 106, 0.01)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Fine notebook/folio grid ruling
  ctx.strokeStyle = GRID_LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < cols; i++) {
    const x = Math.round((i / cols) * w) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let j = 1; j < rows; j++) {
    const y = Math.round((j / rows) * h) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Double-line antique bookplate border frame (outer gold rule + fine inner hair rule!)
  ctx.save();
  ctx.strokeStyle = GOLD_BORDER;
  ctx.lineWidth = 6;
  ctx.shadowColor = 'rgba(216, 177, 106, 0.65)';
  ctx.shadowBlur = 14;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(243, 231, 207, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.restore();
}

export function createHolographicRig(
  dioramaHalfX = 2.58,
  dioramaHalfZ = 1.54,
  wallBottomY = 0.50,
  wallHeight = 3.25
): HolographicRig {
  const group = new THREE.Group();
  group.name = 'Bookish_Folio_Wall_Rig';

  const leftWidth = dioramaHalfX * 2; // 5.16m along back edge (-Z)
  const rightWidth = dioramaHalfZ * 2; // 3.08m along right edge (+X)
  const leftCols = Math.round(leftWidth / CELL_SIZE_M);
  const rightCols = Math.round(rightWidth / CELL_SIZE_M);
  const rows = Math.round(wallHeight / CELL_SIZE_M);

  // ============================================================================
  // 1. LEFT BACK-WALL PANE (Manga Title Bookplate: DOROHEDORO / ドロヘドロ)
  // ============================================================================
  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = 1536;
  leftCanvas.height = 968;
  const leftCtx = leftCanvas.getContext('2d')!;
  const leftTex = new THREE.CanvasTexture(leftCanvas);
  leftTex.colorSpace = THREE.SRGBColorSpace;
  leftTex.anisotropy = 8;

  const redrawLeftPane = () => {
    const w = leftCanvas.width;
    const h = leftCanvas.height;
    drawBookishGridAndFrame(leftCtx, w, h, leftCols, rows);

    leftCtx.save();
    leftCtx.textBaseline = 'top';
    leftCtx.textAlign = 'left';

    // Editorial ex-libris header label
    leftCtx.fillStyle = 'rgba(222, 192, 134, 0.82)';
    leftCtx.font = '500 32px "IBM Plex Mono", "Courier New", monospace';
    leftCtx.fillText('VOL. XXII  •  CH. 151  •  Q HAYASHIDA', 74, 58);

    // Subtle gold divider rule
    leftCtx.strokeStyle = 'rgba(216, 177, 106, 0.55)';
    leftCtx.lineWidth = 2;
    leftCtx.beginPath();
    leftCtx.moveTo(74, 108);
    leftCtx.lineTo(780, 108);
    leftCtx.stroke();

    // Main Manga Title in refined bookish serif with gentle candlelight warmth
    leftCtx.shadowColor = 'rgba(216, 177, 106, 0.55)';
    leftCtx.shadowBlur = 16;
    leftCtx.fillStyle = PARCHMENT_TEXT;
    leftCtx.font = '700 156px "Cormorant Garamond", Georgia, serif';
    leftCtx.fillText('DOROHEDORO', 68, 122);

    // Japanese Serif Subtitle
    leftCtx.fillStyle = GOLD_SUBTEXT;
    leftCtx.font = '700 76px "Noto Serif JP", Georgia, serif';
    leftCtx.fillText('ドロヘドロ', 74, 294);

    // Italic bookplate edition note
    leftCtx.shadowBlur = 8;
    leftCtx.fillStyle = 'rgba(243, 231, 207, 0.72)';
    leftCtx.font = 'italic 600 44px "Cormorant Garamond", Georgia, serif';
    leftCtx.fillText('Winter Snowman Folio  —  Hungry Bug', 76, 392);
    leftCtx.restore();

    leftTex.needsUpdate = true;
  };
  redrawLeftPane();

  const leftMat = new THREE.MeshBasicMaterial({
    map: leftTex,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const leftGeo = new THREE.PlaneGeometry(leftWidth, wallHeight);
  const leftWall = new THREE.Mesh(leftGeo, leftMat);
  leftWall.position.set(0, wallBottomY + wallHeight * 0.5, -dioramaHalfZ);
  leftWall.renderOrder = 2;
  group.add(leftWall);

  // ============================================================================
  // 2. RIGHT BACK-WALL PANE (Dynamic Typewriter / Marginalia Hover Readout)
  // ============================================================================
  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = 1024;
  rightCanvas.height = 1080;
  const rightCtx = rightCanvas.getContext('2d')!;
  const rightTex = new THREE.CanvasTexture(rightCanvas);
  rightTex.colorSpace = THREE.SRGBColorSpace;
  rightTex.anisotropy = 8;

  let lastRightKey = '';
  const updateRightPane = (lines: string[], isHighlighted = false) => {
    const key = `${isHighlighted ? '1' : '0'}:${lines.join('|')}`;
    if (key === lastRightKey) return;
    lastRightKey = key;

    const w = rightCanvas.width;
    const h = rightCanvas.height;
    drawBookishGridAndFrame(rightCtx, w, h, rightCols, rows);

    rightCtx.save();
    rightCtx.textBaseline = 'top';
    rightCtx.textAlign = 'left';

    // Top archival folio index caption
    rightCtx.fillStyle = 'rgba(222, 192, 134, 0.75)';
    rightCtx.font = '500 30px "IBM Plex Mono", "Courier New", monospace';
    rightCtx.fillText(isHighlighted ? 'FIELD NOTE  //  ACTIVE' : 'INDEX  //  EXPLORE', 60, 58);

    rightCtx.strokeStyle = 'rgba(216, 177, 106, 0.50)';
    rightCtx.lineWidth = 2;
    rightCtx.beginPath();
    rightCtx.moveTo(60, 106);
    rightCtx.lineTo(w - 60, 106);
    rightCtx.stroke();

    rightCtx.shadowColor = isHighlighted
      ? 'rgba(240, 168, 98, 0.65)'
      : 'rgba(216, 177, 106, 0.45)';
    rightCtx.shadowBlur = isHighlighted ? 16 : 10;

    let y = 136;
    lines.forEach((line, idx) => {
      if (isHighlighted && idx === 0) {
        rightCtx.fillStyle = PARCHMENT_TEXT;
        rightCtx.font = '700 76px "Cormorant Garamond", Georgia, serif';
        rightCtx.fillText(line, 58, y);
        y += 98;
      } else if (isHighlighted && idx === lines.length - 1) {
        rightCtx.fillStyle = AMBER_HIGHLIGHT;
        rightCtx.font = '500 38px "IBM Plex Mono", "Courier New", monospace';
        rightCtx.fillText(`→ ${line}`, 58, y + 20);
        y += 66;
      } else {
        rightCtx.fillStyle = GOLD_SUBTEXT;
        rightCtx.font = '400 46px "IBM Plex Mono", "Courier New", monospace';
        rightCtx.fillText(line, 58, y);
        y += 68;
      }
    });
    rightCtx.restore();

    rightTex.needsUpdate = true;
  };

  const rightMat = new THREE.MeshBasicMaterial({
    map: rightTex,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const rightGeo = new THREE.PlaneGeometry(rightWidth, wallHeight);
  const rightWall = new THREE.Mesh(rightGeo, rightMat);
  rightWall.position.set(dioramaHalfX, wallBottomY + wallHeight * 0.5, 0);
  rightWall.rotation.y = -Math.PI * 0.5;
  rightWall.renderOrder = 2;
  group.add(rightWall);

  // ============================================================================
  // 3. CRISP 3D ANTIQUE-BRASS CORNER & TOP EDGE ACCENT LINES
  // ============================================================================
  const topY = wallBottomY + wallHeight;
  const edgePts = [
    new THREE.Vector3(dioramaHalfX, wallBottomY, -dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, topY, -dioramaHalfZ),
    new THREE.Vector3(-dioramaHalfX, wallBottomY, -dioramaHalfZ),
    new THREE.Vector3(-dioramaHalfX, topY, -dioramaHalfZ),
    new THREE.Vector3(-dioramaHalfX, topY, -dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, topY, -dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, wallBottomY, dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, topY, dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, topY, -dioramaHalfZ),
    new THREE.Vector3(dioramaHalfX, topY, dioramaHalfZ),
  ];
  const edgeGeo = new THREE.BufferGeometry().setFromPoints(edgePts);
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0xd8b16a,
    transparent: true,
    opacity: 0.88,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  edgeLines.renderOrder = 3;
  group.add(edgeLines);

  // ============================================================================
  // 4. EXTENDED ISOMETRIC ARCHIVAL FLOOR GRID (warm sepia-gold drafting lines)
  // ============================================================================
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 1024;
  floorCanvas.height = 1024;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.clearRect(0, 0, 1024, 1024);

  const floorCells = 28;
  fCtx.strokeStyle = 'rgba(216, 177, 106, 0.20)';
  fCtx.lineWidth = 1.5;
  fCtx.beginPath();
  for (let i = 0; i <= floorCells; i++) {
    const p = (i / floorCells) * 1024;
    fCtx.moveTo(p, 0);
    fCtx.lineTo(p, 1024);
    fCtx.moveTo(0, p);
    fCtx.lineTo(1024, p);
  }
  fCtx.stroke();

  fCtx.globalCompositeOperation = 'destination-in';
  const rad = fCtx.createRadialGradient(512, 512, 95, 512, 512, 505);
  rad.addColorStop(0.0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.62, 'rgba(255,255,255,0.52)');
  rad.addColorStop(1.0, 'rgba(255,255,255,0)');
  fCtx.fillStyle = rad;
  fCtx.fillRect(0, 0, 1024, 1024);

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.anisotropy = 8;
  const floorGeo = new THREE.PlaneGeometry(17.5, 17.5);
  const floorMat = new THREE.MeshBasicMaterial({
    map: floorTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const floorGrid = new THREE.Mesh(floorGeo, floorMat);
  floorGrid.rotation.x = -Math.PI * 0.5;
  floorGrid.position.y = 0.002;
  group.add(floorGrid);

  // Smoothly fade walls if user orbits behind them
  const leftNormal = new THREE.Vector3(0, 0, 1);
  const rightNormal = new THREE.Vector3(-1, 0, 0);
  const toCam = new THREE.Vector3();

  const updateVisibilityForCamera = (camera: THREE.Camera) => {
    toCam.copy(camera.position).sub(leftWall.position).normalize();
    const lDot = toCam.dot(leftNormal);
    leftMat.opacity = THREE.MathUtils.clamp((lDot - 0.04) * 3.5, 0, 0.96);
    leftWall.visible = leftMat.opacity > 0.01;

    toCam.copy(camera.position).sub(rightWall.position).normalize();
    const rDot = toCam.dot(rightNormal);
    rightMat.opacity = THREE.MathUtils.clamp((rDot - 0.04) * 3.5, 0, 0.96);
    rightWall.visible = rightMat.opacity > 0.01;

    edgeMat.opacity = Math.max(leftMat.opacity, rightMat.opacity) * 0.88;
  };

  const dispose = () => {
    leftGeo.dispose();
    leftMat.dispose();
    leftTex.dispose();
    rightGeo.dispose();
    rightMat.dispose();
    rightTex.dispose();
    edgeGeo.dispose();
    edgeMat.dispose();
    floorGeo.dispose();
    floorMat.dispose();
    floorTex.dispose();
  };

  return {
    group,
    leftWall,
    rightWall,
    updateRightPane,
    redrawLeftPane,
    updateVisibilityForCamera,
    dispose,
  };
}
