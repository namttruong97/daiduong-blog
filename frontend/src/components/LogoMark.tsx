import logoPixel from '../assets/logo-pixel-closeup.jpg';

/** Pixel-art portrait logo for Đại Dương Boardgame. */
export function LogoMark() {
  return (
    <img
      src={logoPixel}
      alt="Đại Dương Boardgame"
      className="pixel h-full w-full object-cover object-top"
    />
  );
}
