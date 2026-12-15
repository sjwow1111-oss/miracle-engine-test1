import * as T from "three";
import { Geometry, Point } from "./Geometry";

// One atlas for the hand-drawn paint, stencils and enamel lettering.
// Tile coordinates are inset so the mip chain never samples adjacent signs.
export function paint(
  g: Geometry,
  i: number,
  at: Point,
  width: number,
  height: number,
  yaw = 0,
) {
  const quad = new T.PlaneGeometry(width, height).rotateY(yaw);
  const uv = quad.getAttribute("uv");
  for (let j = 0; j < uv.count; j++)
    uv.setXY(
      j,
      ((i % 2) + 0.005 + uv.getX(j) * 0.99) / 2,
      1 - (Math.floor(i / 2) + 0.99 - 0.98 * uv.getY(j)) / 4,
    );
  g.add(quad, at, 0xffffff, 9);
}
export function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext("2d")!;
  let seed = 1337;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tile(i: number) {
    c.setTransform(1, 0, 0, 1, 1024 * (i % 2), Math.floor(i / 2) * 512);
    c.lineJoin = "round";
    c.lineCap = "round";
  }
  function path(d: string, fill: string, line = 0, edge = "#171520") {
    const p = new Path2D(d);
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = edge;
      c.stroke(p);
    }
    c.fillStyle = fill;
    c.fill(p);
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  function overspray(color: string) {
    for (let i = 0; i < 1100; i++) {
      const a = random() * 6.28;
      const r = 0.53 + random() * 0.47;
      dot(
        512 + Math.cos(a) * 467 * r,
        243 + Math.sin(a) * 203 * r,
        random() ** 6 * 6 + 0.32,
        color,
      );
    }
    for (let i = 0; i < 39; i++) {
      const x = 154 + random() * 701,
        y = 300 + random() * 48,
        h = 15 + random() ** 2 * 105;
      c.fillStyle = color;
      c.fillRect(x, y, 1 + random() * 3, h);
      dot(x + 1, y + h, 1 + random() * 3, color);
    }
  }
  tile(0);
  overspray("#a22b22");
  // Broken halftone sun, lid, iris, tears.
  for (let i = 0; i < 31; i++) {
    const a = i * 0.202;
    c.save();
    c.translate(507, 244);
    c.scale(1.94, 1);
    c.rotate(a);
    path(
      "M-10 51 L2 " + (134 + random() * 85) + " L14 76Z",
      i % 3 ? "#c43629" : "#ffac21",
    );
    c.restore();
  }
  path("M96 250 Q490 -52 901 215 Q550 478 96 250Z", "#e0c494", 37);
  for (let x = 235; x < 770; x += 14)
    for (let y = 173; y < 314; y += 14) dot(x, y, 2.5, "#9b6548");
  dot(493, 227, 120, "#15101a");
  dot(493, 227, 108, "#299392");
  dot(493, 227, 77, "#0f151c");
  dot(455, 188, 25, "#fff2d4");
  dot(507, 220, 9, "#fff2d4");
  path("M58 278 Q420 -78 956 201 Q858 174 846 241 Q520 6 58 278", "#181521");
  path("M666 303 Q720 388 690 418 Q638 445 666 303", "#19949c", 12);
  tile(1);
  overspray("#101521");
  path(
    "M50 300 L237 67 336 123 430 35 517 82 823 36 794 182 969 100 927 299 656 400 390 381 122 429Z",
    "#bf342b",
    17,
  );
  c.save();
  c.transform(1, -0.062, -0.21, 1, 89, 10);
  c.font = "1000 303px Impact, Arial Black, sans-serif";
  c.lineWidth = 48;
  c.strokeStyle = "#13131c";
  c.strokeText("ECHO", 72, 376, 834);
  c.lineWidth = 19;
  c.strokeStyle = "#fdd686";
  c.strokeText("ECHO", 72, 364, 834);
  const grad = c.createLinearGradient(0, 146, 0, 353);
  grad.addColorStop(0, "#d4e0bd");
  grad.addColorStop(0.56, "#358787");
  grad.addColorStop(0.58, "#153246");
  grad.addColorStop(1, "#247080");
  c.fillStyle = grad;
  c.fillText("ECHO", 72, 364, 834);
  c.restore();
  path(
    "M93 427 Q620 309 933 322 L845 398 853 364 Q446 358 93 427",
    "#f8c63a",
    8,
  );
  tile(2);
  overspray("#14303b");
  for (let i = 0; i < 13; i++) {
    const x = 100 + i * 59;
    path(
      "M" + x + " 368 l123 -" + (180 + random() * 142) + " -32 246 88 -130",
      i % 2 ? "#df7a30" : "#863b2b",
      21,
    );
  }
  path(
    "M124 379 Q454 54 793 346 M149 244 Q672 28 907 282 M330 146 Q20 544 812 281 L786 363",
    "#0000",
    13,
    "#18151b",
  );
  path("M235 140 L283 68 318 138 376 73 390 144Z", "#ffc945", 9);
  for (let j = 0; j < 8; j++) {
    tile(j);
    if (j >= 3) {
      const [text, sub] = [
        ["관리실", "01    /    OFFICE"],
        ["방송실", "02    /    STUDIO"],
        ["나가는 곳    ↑", "EXIT"],
        ["솔내 수영장", "SOLNAE     •     1987"],
        ["←   출구   →", "EXIT"],
      ][j - 3];
      c.fillStyle = j === 5 || j === 7 ? "#1c6953" : "#20464d";
      c.fillRect(9, 9, 1006, 494);
      c.strokeStyle = "#dfd2a1";
      c.lineWidth = 11;
      c.strokeRect(29, 29, 966, 454);
      c.fillStyle = "#fff3cf";
      c.textAlign = "center";
      c.font = "bold 187px sans-serif";
      c.fillText(text, 512, 268, 882);
      c.font = "bold 71px monospace";
      c.fillText(sub, 512, 406, 878);
      for (const x of [57, 963])
        for (const y of [58, 454]) dot(x, y, 12, "#231e16");
    }
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 6800; i++)
      dot(random() * 1024, random() * 512, random() ** 5 * 3.9 + 0.31, "#0009");
    c.globalCompositeOperation = "source-over";
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
