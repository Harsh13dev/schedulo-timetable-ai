import { useRef, useMemo, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ── Calendar grid geometry (built once) ─────────────── */
function useCalendarGrid() {
    return useMemo(() => {
        const points = [];
        const w = 1.55, h = 1.35;
        const cols = 7, rows = 5;
        const cw = w / cols, ch = h / rows;
        const x0 = -w / 2, y0 = -0.6;

        for (let c = 0; c <= cols; c++) {
            points.push(x0 + c * cw, y0, 0.062);
            points.push(x0 + c * cw, y0 + h, 0.062);
        }
        for (let r = 0; r <= rows; r++) {
            points.push(x0, y0 + r * ch, 0.062);
            points.push(x0 + w, y0 + r * ch, 0.062);
        }

        const geom = new THREE.BufferGeometry();
        geom.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
        return geom;
    }, []);
}

/* ── Day dot positions ───────────────────────────────── */
function useDayDots() {
    return useMemo(() => {
        const dots = [];
        const w = 1.55, h = 1.35;
        const cols = 7, rows = 5;
        const cw = w / cols, ch = h / rows;
        const x0 = -w / 2 + cw / 2;
        const y0 = -0.6 + ch / 2;

        // predefined pattern so it doesn't randomise on each render
        const filled = [
            [0, 0], [1, 0], [2, 0], [4, 0], [6, 0],
            [0, 1], [2, 1], [3, 1], [5, 1], [6, 1],
            [1, 2], [2, 2], [3, 2], [4, 2], [6, 2],
            [0, 3], [1, 3], [3, 3], [5, 3],
            [0, 4], [2, 4], [3, 4], [4, 4], [6, 4],
        ];

        filled.forEach(([c, r]) => {
            const color =
                c === 0 ? "#fb7185" :
                    (c + r) % 5 === 0 ? "#10b981" :
                        (r + c) % 3 === 0 ? "#f59e0b" : "#818cf8";
            dots.push({ pos: [x0 + c * cw, y0 + r * ch, 0.072], color });
        });

        return dots;
    }, []);
}

/* ── Orbiting particle ───────────────────────────────── */
function OrbitDot({ index }) {
    const ref = useRef();
    const colors = ["#10b981", "#fb7185", "#f59e0b", "#818cf8"];
    const radii = [2.2, 2.45, 2.1, 2.6];
    const speeds = [0.55, 0.7, 0.45, 0.65];
    const yTilts = [0.25, 0.4, 0.3, 0.2];
    const phases = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];

    useFrame(({ clock }) => {
        if (!ref.current) return;
        const t = clock.getElapsedTime() * speeds[index] + phases[index];
        ref.current.position.set(
            Math.cos(t) * radii[index],
            Math.sin(t) * yTilts[index],
            Math.sin(t) * radii[index]
        );
    });

    return (
        <mesh ref={ref}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color={colors[index]} emissive={colors[index]} emissiveIntensity={3} />
        </mesh>
    );
}

/* ── Calendar 3D panel ───────────────────────────────── */
function CalendarPanel({ mouseRef }) {
    const groupRef = useRef();
    const gridGeom = useCalendarGrid();
    const dayDots = useDayDots();

    useFrame(({ clock }) => {
        if (!groupRef.current) return;
        const t = clock.getElapsedTime();
        const mx = mouseRef.current.x * 0.35;
        const my = -mouseRef.current.y * 0.2;
        groupRef.current.rotation.y = Math.sin(t * 0.28) * 0.45 + mx;
        groupRef.current.rotation.x = Math.sin(t * 0.18) * 0.12 + my;
        groupRef.current.position.y = Math.sin(t * 0.65) * 0.1;
    });

    return (
        <group ref={groupRef}>

            {/* ── Calendar body ──────────────────── */}
            <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[1.8, 2.55, 0.1]} />
                <meshStandardMaterial color="#0f0e2a" metalness={0.4} roughness={0.5} />
            </mesh>

            {/* Body border glow (wireframe outline) */}
            <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[1.82, 2.57, 0.1]} />
                <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={0.25} wireframe />
            </mesh>

            {/* ── Header strip ───────────────────── */}
            <mesh position={[0, 1.08, 0.01]}>
                <boxGeometry args={[1.8, 0.58, 0.12]} />
                <meshStandardMaterial color="#4f46e5" emissive="#6366f1" emissiveIntensity={0.7} metalness={0.6} roughness={0.3} />
            </mesh>

            {/* Header label dots (M T W T F S S) */}
            {[-0.65, -0.43, -0.215, 0, 0.215, 0.43, 0.65].map((x, i) => (
                <mesh key={i} position={[x, 1.08, 0.07]}>
                    <sphereGeometry args={[0.04, 8, 8]} />
                    <meshStandardMaterial color={i === 5 || i === 6 ? "#fb7185" : "white"} emissive={i === 5 || i === 6 ? "#fb7185" : "#c7d2fe"} emissiveIntensity={1} />
                </mesh>
            ))}

            {/* ── Highlighted "today" cell ────────── */}
            <mesh position={[0.215, -0.05, 0.065]}>
                <boxGeometry args={[0.17, 0.17, 0.015]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={1} metalness={0.3} roughness={0.4} />
            </mesh>

            {/* ── Day dots ───────────────────────── */}
            {dayDots.map(({ pos, color }, i) => (
                <mesh key={i} position={pos}>
                    <sphereGeometry args={[0.045, 8, 8]} />
                    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
                </mesh>
            ))}

            {/* ── Grid lines ─────────────────────── */}
            <lineSegments geometry={gridGeom}>
                <lineBasicMaterial color="#6366f1" transparent opacity={0.35} />
            </lineSegments>

            {/* ── Binding rings ──────────────────── */}
            {[-0.45, 0.45].map((x, i) => (
                <mesh key={i} position={[x, 1.41, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.14, 0.04, 10, 28]} />
                    <meshStandardMaterial color="#818cf8" emissive="#6366f1" emissiveIntensity={0.8} metalness={0.9} roughness={0.1} />
                </mesh>
            ))}

            {/* ── Outer orbit ring ───────────────── */}
            <mesh rotation={[Math.PI * 0.38, 0.3, 0]}>
                <torusGeometry args={[1.85, 0.018, 6, 80]} />
                <meshStandardMaterial color="#818cf8" emissive="#818cf8" emissiveIntensity={0.6} transparent opacity={0.5} />
            </mesh>
            <mesh rotation={[Math.PI * 0.15, 0.7, 0.4]}>
                <torusGeometry args={[2.0, 0.013, 6, 80]} />
                <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.6} transparent opacity={0.4} />
            </mesh>

            {/* ── Orbiting particles ─────────────── */}
            {[0, 1, 2, 3].map(i => <OrbitDot key={i} index={i} />)}

        </group>
    );
}

/* ── Canvas export ───────────────────────────────────── */
function CalendarCube({ mouseRef }) {
    return (
        <div style={{ width: "100%", height: "440px" }}>
            <Canvas
                camera={{ position: [0, 0, 6.5], fov: 42 }}
                gl={{ antialias: true, alpha: true }}
                style={{ background: "transparent" }}
                dpr={Math.min(window.devicePixelRatio, 2)}
            >
                <ambientLight intensity={0.5} />
                <pointLight position={[5, 6, 5]} intensity={4} color="#818cf8" />
                <pointLight position={[-5, -4, -3]} intensity={2} color="#4f46e5" />
                <pointLight position={[0, 5, 4]} intensity={2} color="#c7d2fe" />
                <pointLight position={[3, -2, 5]} intensity={2} color="#10b981" />

                <Suspense fallback={null}>
                    <CalendarPanel mouseRef={mouseRef} />
                </Suspense>
            </Canvas>
        </div>
    );
}

export default CalendarCube;
