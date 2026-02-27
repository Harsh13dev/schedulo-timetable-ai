import { useEffect, useRef } from "react";

function SpaceBackground() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        let animId;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener("resize", resize);

        // Stars
        const stars = Array.from({ length: 200 }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: Math.random() * 1.5 + 0.3,
            alpha: Math.random(),
            speed: Math.random() * 0.005 + 0.002,
            phase: Math.random() * Math.PI * 2,
        }));

        // Orbs
        const orbs = [
            { x: 0.15, y: 0.4, radius: 300, color: "rgba(99,102,241,0.12)", vx: 0.00008, vy: 0.00005 },
            { x: 0.8, y: 0.15, radius: 250, color: "rgba(99,102,241,0.08)", vx: -0.00006, vy: 0.00007 },
            { x: 0.55, y: 0.75, radius: 200, color: "rgba(16,185,129,0.07)", vx: 0.00004, vy: -0.00006 },
            { x: 0.9, y: 0.7, radius: 180, color: "rgba(30,27,75,0.6)", vx: -0.00005, vy: -0.00004 },
        ];

        let tick = 0;

        const draw = () => {
            tick++;
            const W = canvas.width;
            const H = canvas.height;
            ctx.clearRect(0, 0, W, H);

            // Background gradient
            const bg = ctx.createRadialGradient(W * 0.2, H * 0.5, 0, W * 0.5, H * 0.5, W);
            bg.addColorStop(0, "#0d0b22");
            bg.addColorStop(0.5, "#020617");
            bg.addColorStop(1, "#020617");
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Orbs
            orbs.forEach(orb => {
                orb.x += orb.vx;
                orb.y += orb.vy;
                // Bounce lightly
                if (orb.x < 0 || orb.x > 1) orb.vx *= -1;
                if (orb.y < 0 || orb.y > 1) orb.vy *= -1;

                const grad = ctx.createRadialGradient(
                    orb.x * W, orb.y * H, 0,
                    orb.x * W, orb.y * H, orb.radius
                );
                grad.addColorStop(0, orb.color);
                grad.addColorStop(1, "transparent");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(orb.x * W, orb.y * H, orb.radius, 0, Math.PI * 2);
                ctx.fill();
            });

            // Stars
            stars.forEach(s => {
                s.alpha = 0.3 + 0.7 * Math.abs(Math.sin(tick * s.speed + s.phase));
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(200, 210, 255, ${s.alpha})`;
                ctx.fill();
            });

            animId = requestAnimationFrame(draw);
        };
        draw();

        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener("resize", resize);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 0,
                pointerEvents: "none",
            }}
        />
    );
}

export default SpaceBackground;
