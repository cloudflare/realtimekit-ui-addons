import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import RealtimeKitVideoBackgroundTransformer from '@cloudflare/realtimekit-virtual-background';
import VideoBGAddon from '../src/video-background';

vi.mock('@cloudflare/realtimekit-virtual-background', () => ({
  default: { isSupported: vi.fn(), init: vi.fn() },
}));

const imageURL = 'https://example.com/background.jpg';
const imageAsDataURL = 'data:image/png;base64,AA==';

const createBackgroundBlurVideoMiddleware = vi.fn();
const createStaticBackgroundVideoMiddleware = vi.fn();
const removeAllVideoMiddlewares = vi.fn();

const createAddon = () => {
  const meeting = {
    self: {
      addVideoMiddleware: vi.fn(),
      removeAllVideoMiddlewares,
      setVideoMiddlewareGlobalConfig: vi.fn(),
    },
  };
  return VideoBGAddon.init({
    images: [imageURL],
    meeting: meeting as never,
    modes: ['blur', 'virtual'],
  });
};

const highlighted = () =>
  document.querySelector('rtk-background-changer')?.shadowRoot?.querySelector('.highlighted')?.classList;

beforeEach(() => {
  vi.mocked(RealtimeKitVideoBackgroundTransformer.isSupported).mockReturnValue(true);
  vi.mocked(RealtimeKitVideoBackgroundTransformer.init).mockResolvedValue({
    createBackgroundBlurVideoMiddleware,
    createStaticBackgroundVideoMiddleware,
  } as never);
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('VideoBGAddon', () => {
  it('allows another update after the transformer fails to load', async () => {
    const addon = await createAddon();
    vi.mocked(RealtimeKitVideoBackgroundTransformer.init).mockRejectedValueOnce(new Error('load failed'));

    await expect(addon.applyBlurBackground()).rejects.toThrow('load failed');
    await expect(addon.applyBlurBackground()).resolves.toMatchObject({ isSuccessful: true });
    expect(highlighted()?.contains('js-blur-middleware')).toBe(true);
  });

  it('shows no background after a virtual background fails to apply', async () => {
    const addon = await createAddon();
    await addon.applyBlurBackground();
    createStaticBackgroundVideoMiddleware.mockRejectedValueOnce(new Error('apply failed'));

    await expect(addon.applyVirtualBackground(imageURL, imageAsDataURL)).rejects.toThrow('apply failed');
    expect(highlighted()?.contains('js-no-middleware')).toBe(true);
    await expect(addon.applyVirtualBackground(imageURL, imageAsDataURL)).resolves.toMatchObject({
      isSuccessful: true,
    });
  });

  it('allows another update after removing the background fails', async () => {
    const addon = await createAddon();
    removeAllVideoMiddlewares.mockRejectedValueOnce(new Error('remove failed'));

    await expect(addon.removeBackground()).rejects.toThrow('remove failed');
    await expect(addon.removeBackground()).resolves.toMatchObject({ isSuccessful: true });
  });
});
