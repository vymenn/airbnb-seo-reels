// Settings shared by every composition in this project.
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

// Instagram/TikTok UI covers the edges: keep all important text and
// graphics between x=120 and x=960 (width 840).
export const SAFE_LEFT = 120;
export const SAFE_RIGHT = 960;
export const SAFE_WIDTH = SAFE_RIGHT - SAFE_LEFT;

// The original clip. Never modify it: public/talking.mp4
export const CLIP = 'talking.mp4';

// Person mask: one grayscale PNG per source frame, white = me, black = background.
export const MASK_DIR = 'mask';
