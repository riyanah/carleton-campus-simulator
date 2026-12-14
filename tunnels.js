// Walkable tunnels from OpenStreetMap centerlines (named Tunnel A–G and unnamed
// tunnel=yes footways). Cross-section is a fixed corridor, not a survey.
// Links marked "approx" are real centerlines whose nearest campus building is
// 18–28 m away — the gap is not a fabricated hallway.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {codeFor} from './campus.js'

const segments = []
const portals = []
const root = new T.Group()
root.userData.tunnel = true
root.visible = false
let ready = false

function addBox(list, w, h, d, x, y, z, angle) {
  const g = new T.BoxGeometry(w, h, d)
  g.rotateY(angle)
  g.translate(x, y, z)
  list.push(g)
}

function sign(text, x, y, z, angle, sub) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#141414'
  g.fillRect(0, 0, 1024, 256)
  g.fillStyle = '#c8102e'
  g.fillRect(0, 0, 18, 256)
  g.fillStyle = '#f7f4f0'
  g.font = '600 92px sans-serif'
  g.textAlign = 'center'
  g.fillText(text, 530, 110, 920)
  g.font = '500 42px sans-serif'
  g.fillStyle = '#d9d3c8'
  g.fillText(sub, 530, 190, 920)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(2.2, 0.55), new T.MeshBasicMaterial({map, side: T.DoubleSide}))
  mesh.position.set(x, y, z)
  mesh.rotation.y = angle
  mesh.userData.tunnel = true
  root.add(mesh)
}

export function prepareTunnels(scene, data, elevation) {
  if (ready) return
  ready = true
  const floorY = (x, z) => elevation(x, z) - 3.45
  const floors = [], walls = [], lights = [], stripes = []
  for (const [name, pts, confidence] of data.tunnels || []) {
    for (let i = 1; i < pts.length; i++) {
      const [sx, sz] = pts[i - 1], [ex, ez] = pts[i]
      const total = Math.hypot(ex - sx, ez - sz)
      if (total < 0.45) continue
      const pieces = Math.max(1, Math.ceil(total / 6))
      for (let k = 0; k < pieces; k++) {
      const ax = sx + (ex - sx) * k / pieces, az = sz + (ez - sz) * k / pieces
      const bx = sx + (ex - sx) * (k + 1) / pieces, bz = sz + (ez - sz) * (k + 1) / pieces
      const len = Math.hypot(bx - ax, bz - az)
      if (len < 0.3) continue
      const angle = -Math.atan2(bz - az, bx - ax)
      const mx = (ax + bx) / 2, mz = (az + bz) / 2
      const y = (floorY(ax, az) + floorY(bx, bz)) / 2
      const px = Math.sin(angle), pz = Math.cos(angle)
      segments.push({ax, az, bx, bz, len, name, confidence})
      addBox(floors, len + .2, 0.16, 3.15, mx, y, mz, angle)
      addBox(walls, len + .2, 2.7, 0.16, mx + px * 1.52, y + 1.35, mz + pz * 1.52, angle)
      addBox(walls, len + .2, 2.7, 0.16, mx - px * 1.52, y + 1.35, mz - pz * 1.52, angle)
      addBox(floors, len + .2, 0.12, 3.2, mx, y + 2.75, mz, angle)
      addBox(stripes, len + .2, 0.08, 0.12, mx + px * 1.4, y + 1.15, mz + pz * 1.4, angle)
      if ((i + k) % 2 === 0) addBox(lights, 1.4, 0.06, 0.28, mx, y + 2.62, mz, angle)
      }
    }
  }
  const paint = (list, color, basic = false) => {
    if (!list.length) return
    const mat = basic
      ? new T.MeshBasicMaterial({color})
      : new T.MeshLambertMaterial({color})
    const mesh = new T.Mesh(mergeGeometries(list), mat)
    mesh.userData.tunnel = true
    mesh.castShadow = mesh.receiveShadow = !basic
    root.add(mesh)
  }
  paint(floors, '#9a948c', true)
  paint(walls, '#efe8de', true)
  paint(stripes, '#c8102e', true)
  paint(lights, '#fff1c9', true)

  for (const link of data.tunnelLinks || []) {
    const y = floorY(link.x, link.z) + 1.7
    let ang = 0, best = Infinity
    for (const s of segments) {
      const dx = s.bx - s.ax, dz = s.bz - s.az
      const t = Math.max(0, Math.min(1, ((link.x - s.ax) * dx + (link.z - s.az) * dz) / (dx * dx + dz * dz || 1)))
      const d = Math.hypot(link.x - (s.ax + t * dx), link.z - (s.az + t * dz))
      if (d < best) {best = d; ang = -Math.atan2(dz, dx)}
    }
    portals.push({...link, y})
    const approx = link.confidence !== 'osm'
    sign(
      `${codeFor(link.building)}   ${link.building}`,
      link.x + Math.sin(ang) * 1.45, y, link.z + Math.cos(ang) * 1.45, ang + Math.PI,
      approx ? `Approximate · ${link.distance} m off the OSM centerline` : `${link.tunnel} · OSM centerline`,
    )
  }
  scene.add(root)
}

export function tunnelHeading(x, z) {
  let best = Infinity, dx = 0, dz = -1
  for (const s of segments) {
    const sx = s.bx - s.ax, sz = s.bz - s.az
    const t = Math.max(0, Math.min(1, ((x - s.ax) * sx + (z - s.az) * sz) / (sx * sx + sz * sz || 1)))
    const d = Math.hypot(x - (s.ax + t * sx), z - (s.az + t * sz))
    if (d < best) {best = d; dx = sx; dz = sz}
  }
  return Math.atan2(dx, -dz)
}
export function tunnelFloor(x, z, elevation) {
  return elevation(x, z) - 3.45
}

export function showTunnels(on) {
  root.visible = on
}

export function tunnelBlocked(x, z, pad = 0.3) {
  if (!segments.length) return 'Tunnel'
  let best = Infinity
  for (const s of segments) {
    const dx = s.bx - s.ax, dz = s.bz - s.az
    const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)))
    const d = Math.hypot(x - (s.ax + t * dx), z - (s.az + t * dz))
    if (d < best) best = d
  }
  return best > 1.42 - pad ? 'Tunnel wall' : false
}

export function nearestPortal(x, z, range = 3.4) {
  let best = null, dist = range
  for (const p of portals) {
    const d = Math.hypot(p.x - x, p.z - z)
    if (d < dist) {dist = d; best = p}
  }
  return best
}

export function portalFor(name) {
  return portals.find(p => p.building === name) || null
}
