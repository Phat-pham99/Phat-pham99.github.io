import { useEffect, useMemo, useRef, useState } from 'react';
import matrix, { type MatrixInstance } from 'cmatrix/dist/matrix.mjs';
import { usePrefersReducedMotion } from '../hooks/useTypewriter';

const FONT_SIZE_BREAKPOINTS = [
  { max: 639, size: 10 }, // base / small
  { max: 767, size: 12 }, // sm
  { max: 1023, size: 16 }, // md
  { max: 1279, size: 18 }, // lg
  { max: 1535, size: 20 }, // xl
];

function responsiveFontSize(width: number) {
  if (width >= 1536) return 20;
  return FONT_SIZE_BREAKPOINTS.find((b) => width <= b.max)?.size ?? 16;
}

interface CMatrixProps {
  className?: string;
  chars?: string[];
  font?: string;
  font_size?: number;
  color?: string;
}

type CanvasWithMatrix = HTMLCanvasElement & { _matrix?: MatrixInstance };

function readDimensions(canvas: HTMLCanvasElement) {
  return {
    width: Math.max(1, canvas.clientWidth),
    height: Math.max(1, canvas.clientHeight),
  };
}

export default function CMatrix({ className = '', chars, font, font_size, color = '#0F0' }: CMatrixProps) {
  const canvasRef = useRef<CanvasWithMatrix>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  const size = useMemo(() => {
    if (font_size !== undefined) return font_size;
    return responsiveFontSize(dimensions?.width ?? 0);
  }, [font_size, dimensions?.width]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateDimensions = () => {
      const next = readDimensions(canvas);
      setDimensions((prev) => (prev?.width === next.width && prev?.height === next.height ? prev : next));
    };

    updateDimensions();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateDimensions);
      return () => window.removeEventListener('resize', updateDimensions);
    }

    const observer = new ResizeObserver(updateDimensions);
    observer.observe(canvas);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions) return;
    if (reducedMotion) return;

    const inst = {
      chars,
      font,
      font_size: size,
      color,
      width: dimensions.width,
      height: dimensions.height,
      resize: false,
      exit: false,
    };

    matrix(canvas, inst);

    return () => {
      if (canvas._matrix) {
        canvas._matrix.stop();
        canvas._matrix.clear();
        delete canvas._matrix;
      }
    };
  }, [chars, font, size, color, reducedMotion]);

  useEffect(() => {
    if (!dimensions || reducedMotion) return;
    const inst = canvasRef.current?._matrix;
    if (inst && typeof inst.resize === 'function') {
      inst.resize(dimensions.width, dimensions.height);
    }
  }, [dimensions, reducedMotion]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
