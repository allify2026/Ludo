import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  shape: 'rect' | 'circle' | 'ribbon' | 'star';
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
}

const CONFETTI_PALETTE = [
  '#DC2626', // Ruby Red
  '#059669', // Emerald Green
  '#F59E0B', // Marigold Gold
  '#2563EB', // Cobalt Blue
  '#FBBF24', // Sunburst Yellow
  '#EC4899', // Festive Coral Pink
  '#14B8A6', // Bright Teal
  '#FFFBEB', // Warm Ivory Shimmer
];

export interface ConfettiCanvasProps {
  /** Incrementing counter to fire a celebratory finish-line burst from the center */
  burstTrigger: number;
  /** Optional accent color to weight the burst toward the scoring player */
  burstAccentColor?: string;
  /** Continuous multi-cannon victory celebration mode */
  victoryActive: boolean;
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerAngle = outerAngle + Math.PI / 5;
    if (i === 0) {
      ctx.moveTo(Math.cos(outerAngle) * r, Math.sin(outerAngle) * r);
    } else {
      ctx.lineTo(Math.cos(outerAngle) * r, Math.sin(outerAngle) * r);
    }
    ctx.lineTo(Math.cos(innerAngle) * (r * 0.46), Math.sin(innerAngle) * (r * 0.46));
  }
  ctx.closePath();
  ctx.fill();
}

export function ConfettiCanvas({
  burstTrigger,
  burstAccentColor,
  victoryActive,
}: ConfettiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const victoryRef = useRef<boolean>(victoryActive);

  useEffect(() => {
    victoryRef.current = victoryActive;
  }, [victoryActive]);

  const spawnParticles = (
    originX: number,
    originY: number,
    count: number,
    spreadAngle: number,
    baseAngle: number,
    minSpeed: number,
    maxSpeed: number,
    accentHex?: string
  ) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const actualCount = prefersReduced ? Math.min(18, count) : count;

    const palette = accentHex
      ? [accentHex, accentHex, '#FBBF24', ...CONFETTI_PALETTE]
      : CONFETTI_PALETTE;
    const shapes: Particle['shape'][] = ['rect', 'ribbon', 'circle', 'star'];

    for (let i = 0; i < actualCount; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spreadAngle;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      particlesRef.current.push({
        x: originX + (Math.random() - 0.5) * 24,
        y: originY + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 7,
        color: palette[Math.floor(Math.random() * palette.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.22,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 0.08 + Math.random() * 0.14,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        alpha: 1,
        decay: 0.0055 + Math.random() * 0.0045,
        gravity: 0.22 + Math.random() * 0.1,
        drag: 0.982,
      });
    }
  };

  // Start / maintain animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    let frame = 0;

    const render = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      // Periodic stadium cannons during victory celebration
      if (victoryRef.current) {
        frame++;
        if (frame === 1 || frame % 65 === 0) {
          // Left cannon
          spawnParticles(width * 0.08, height * 0.72, 42, 0.9, -Math.PI * 0.34, 9, 17);
          // Right cannon
          spawnParticles(width * 0.92, height * 0.72, 42, 0.9, -Math.PI * 0.66, 9, 17);
        }
        if (frame % 26 === 0) {
          // Gentle top celebration shower
          spawnParticles(
            width * (0.15 + Math.random() * 0.7),
            -12,
            10,
            1.1,
            Math.PI * 0.5,
            2,
            5.5
          );
        }
      } else {
        frame = 0;
      }

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx + Math.sin(p.tilt) * 0.75;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02 || p.y > height + 60) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const flutterScaleY = Math.cos(p.tilt);
        ctx.scale(1, Math.abs(flutterScaleY) < 0.15 ? 0.15 : flutterScaleY);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.68);
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.85, -p.size * 0.24, p.size * 1.7, p.size * 0.48);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawStar(ctx, p.size * 0.58);
        }

        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Trigger a joyful finish-line burst whenever a token reaches home
  useEffect(() => {
    if (burstTrigger <= 0) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Radial celebration burst centered on viewport
    spawnParticles(
      width * 0.5,
      height * 0.48,
      78,
      Math.PI * 2,
      -Math.PI / 2,
      5,
      14,
      burstAccentColor
    );
    // Secondary upward golden shower
    spawnParticles(
      width * 0.5,
      height * 0.5,
      36,
      1.3,
      -Math.PI / 2,
      8,
      16,
      '#FBBF24'
    );
  }, [burstTrigger, burstAccentColor]);

  // Initial grand victory cannon burst on entering victory state
  useEffect(() => {
    if (!victoryActive) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    spawnParticles(width * 0.5, height * 0.44, 110, Math.PI * 2, -Math.PI / 2, 6, 18);
  }, [victoryActive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 w-full h-full"
    />
  );
}
