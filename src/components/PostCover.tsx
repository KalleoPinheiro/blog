interface PostCoverProps {
  src: string;
  alt?: string;
  title: string;
}

/**
 * 1600x900 (16:9) é a proporção padrão das capas do blog. Uma capa externa
 * pode ter outra proporção: width/height só reservam o espaço para evitar
 * salto de layout, e o CSS (w-full, altura automática) mantém a proporção
 * real da imagem.
 */
export const COVER_WIDTH = 1600;
export const COVER_HEIGHT = 900;

export function PostCover({ src, alt, title }: PostCoverProps) {
  return (
    // biome-ignore lint/performance/noImgElement: a capa é opcional e pode ser uma URL externa
    <img
      src={src}
      alt={alt ?? title}
      width={COVER_WIDTH}
      height={COVER_HEIGHT}
      className="mt-10 w-full h-auto rounded-lg"
    />
  );
}
