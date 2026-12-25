import { useEffect, useRef } from "react";
export default function HeroWave() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const lineWidths = [5, 3, 4];
    const amp = [105, 65, 176];
    useEffect(() => {
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        let width = (canvas.width = 1820); // Match w-80 (320px)
        let height = (canvas.height = 420);
        let t = 0;
        let animationFrameId: number;

        const step = 2; // Optimize by drawing every 2 pixels

        function draw() {
            ctx.clearRect(0, 0, width, height);
            ctx.strokeStyle = "black";

            const centerY = height / 2;

            for (let i = 0; i < 3; i++) {
                ctx.lineWidth = lineWidths[i];
                const offset = i * 0.4;
                const amplitude = amp[i] + Math.sin(t + i) * 10;
                const frequency = 0.008 + i * 0.0008;

                ctx.beginPath();
                for (let x = 0; x <= width; x += step) {
                    // Taper amplitude to 0 at edges using a parabolic envelope
                    const taper = 1 - ((x - width / 2) / (width / 2)) ** 2; // Parabolic taper
                    const y = centerY + Math.sin(x * frequency + t + offset) * amplitude * taper;
                    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            const pulseSpeed = 0.02 + 0.05 * (Math.sin(t * 0.5) + 1);
            t += pulseSpeed;
            animationFrameId = requestAnimationFrame(draw);
        }

        draw();

        const handleResize = () => {
            width = canvas.width = 320; // Keep fixed for w-80
            height = canvas.height = 420;
        };

        window.addEventListener("resize", handleResize);

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    return (
        <div className="w-80 overflow-hidden">
            <canvas ref={canvasRef} className="w-full h-[120px] mb-10" />
        </div>
    );
}