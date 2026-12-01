import { Canvas } from '@react-three/fiber'
import { OrbitControls, Sphere, Cylinder, Text } from '@react-three/drei'
import { useMemo } from 'react'

// ─── 3D DECORATIONS ENGINE ───
function Decorations({ theme, venue }) {
  const w = venue.width
  const l = venue.length

  const themeConfig = useMemo(() => {
    switch (theme) {
      case 'Wedding':
        return { drape: '#f8fafc', lights: '#fde047', stageColor: '#e2e8f0' }
      case 'Birthday':
        return { drape: '#f472b6', lights: '#38bdf8', stageColor: '#fb923c' }
      case 'Housewarming':
        return { drape: '#fcd34d', lights: '#f87171', stageColor: '#fb923c' }
      default:
        return { drape: '#cbd5e1', lights: '#fde047', stageColor: '#a78bfa' }
    }
  }, [theme])

  return (
    <group>
      {/* Ceiling Drapes */}
      <mesh position={[0, 12, 0]}>
        <boxGeometry args={[w, 0.2, l]} />
        <meshStandardMaterial color={themeConfig.drape} transparent opacity={0.4} />
      </mesh>

      {/* Backdrop Wall */}
      <mesh position={[0, 6, -l / 2 + 0.5]}>
        <boxGeometry args={[w, 12, 0.5]} />
        <meshStandardMaterial color={themeConfig.drape} />
      </mesh>

      {/* Floral Pillars */}
      <Cylinder args={[1, 1, 8]} position={[-w / 2 + 1, 4, -l / 2 + 1]}>
        <meshStandardMaterial color={themeConfig.stageColor} />
      </Cylinder>
      <Cylinder args={[1, 1, 8]} position={[w / 2 - 1, 4, -l / 2 + 1]}>
        <meshStandardMaterial color={themeConfig.stageColor} />
      </Cylinder>
      <Cylinder args={[1, 1, 8]} position={[-w / 2 + 1, 4, l / 2 - 1]}>
        <meshStandardMaterial color={themeConfig.stageColor} />
      </Cylinder>
      <Cylinder args={[1, 1, 8]} position={[w / 2 - 1, 4, l / 2 - 1]}>
        <meshStandardMaterial color={themeConfig.stageColor} />
      </Cylinder>

      {/* String Lights */}
      {Array.from({ length: 20 }).map((_, i) => (
        <Sphere key={i} args={[0.3, 16, 16]} position={[
          (Math.random() - 0.5) * (w - 2), 
          10 + Math.random() * 2, 
          (Math.random() - 0.5) * (l - 2)
        ]}>
          <meshStandardMaterial color={themeConfig.lights} emissive={themeConfig.lights} emissiveIntensity={2} />
        </Sphere>
      ))}
    </group>
  )
}

function Block3D({ block, venue }) {
  const x = block.x + block.w / 2 - venue.width / 2
  const z = block.y + block.h / 2 - venue.length / 2

  let height = 0.5
  let color = block.color || '#38bdf8'
  let yPos = height / 2

  if (block.type === 'stage') {
    height = 2.5 
    yPos = height / 2
    color = '#a78bfa'
  } else if (block.type === 'furniture') {
    height = 1.0 
    yPos = height / 2
    color = block.name.includes('Round') ? '#38bdf8' : '#4ade80'
    
    if (block.name.includes('Round') || (block.w === block.h && block.w >= 4)) {
      return (
        <mesh position={[x, yPos, z]}>
          <cylinderGeometry args={[block.w / 2, block.w / 2, height, 32]} />
          <meshStandardMaterial color={color} />
        </mesh>
      )
    }
  } else if (block.type === 'aisle') {
    height = 0.05
    yPos = 0.02
    color = '#334155'
    } else if (block.type === 'zone') {
    height = 0.2
    yPos = 0.1
    if (block.name === 'Food') color = '#fb923c'
    if (block.name === 'Photo') color = '#f472b6'
    if (block.name === 'Entrance') color = '#38bdf8'
  }

  return (
    <mesh position={[x, yPos, z]}>
      <boxGeometry args={[block.w, height, block.h]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

export default function ThreeLayout({ layout, venue, seating, theme }) {
  if (!layout || !layout.blocks) {
    return (
      <div style={{ height: '500px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1424', borderRadius: 12 }}>
        <p className="muted">Loading 3D Venue...</p>
      </div>
    )
  }

  // ─── FIXED: Variables are properly defined here ───
  const floorW = venue.width
  const floorL = venue.length
  const camDistance = Math.max(floorW, floorL) * 1.5

  return (
    <div style={{ width: '100%', height: '500px', background: '#0b1424', borderRadius: 12, overflow: 'hidden', border: '1px solid #1e293b' }}>
      <Canvas camera={{ position: [0, camDistance, camDistance], fov: 50 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[20, 40, 20]} intensity={1.5} />

        <Decorations theme={theme} venue={venue} />

        {layout.blocks.map((block, i) => (
          <Block3D key={i} block={block} venue={venue} />
        ))}

        {/* Zone Labels */}
        {layout.blocks.filter(b => b.type === 'zone').map((z, i) => (
          <Text key={i} position={[z.x + z.w/2 - venue.width/2, 1.5, z.y + z.h/2 - venue.length/2]} fontSize={1.5} color="#ffffff">
            {z.name}
          </Text>
        ))}

        <OrbitControls target={[0, 0, 0]} />
      </Canvas>
    </div>
  )
}