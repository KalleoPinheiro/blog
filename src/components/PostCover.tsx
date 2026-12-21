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

interface CardCoverProps {
  src: string;
  alt?: string;
  title: string;
  /** A capa do destaque fica acima da dobra: carrega já. As da lista, lazy. */
  priority?: boolean;
}

/**
 * Miniatura 16:9 dos cards. `aspect-video` + `object-cover` recortam em vez
 * de distorcer uma capa fora da proporção; width/height reservam o espaço.
 */
export function CardCover({
  src,
  alt,
  title,
  priority = false,
}: CardCoverProps) {
  return (
    // biome-ignore lint/performance/noImgElement: export estático, sem otimizador de imagem
    <img
      src={src}
      alt={alt ?? title}
      width={COVER_WIDTH}
      height={COVER_HEIGHT}
      loading={priority ? undefined : "lazy"}
      decoding="async"
      className="block w-full h-auto aspect-video object-cover"
    />
  );
}
