declare module 'cmatrix/dist/matrix.mjs' {
  export interface MatrixInstance {
    stop(): void;
    clear(): void;
    resize?(width: number, height: number): void;
  }

  export interface MatrixOptions {
    chars?: string[] | null;
    font?: string;
    font_size?: number;
    color?: string;
    background?: string;
    width?: number | null;
    height?: number | null;
    resize?: boolean;
    /** When true (default), resolves once the user presses q/Escape. */
    exit?: boolean;
    mount?: (instance: MatrixInstance) => void;
    unmount?: (instance: MatrixInstance) => void;
  }

  export default function matrix(canvas: HTMLCanvasElement, options?: MatrixOptions): Promise<void> | undefined;
}
