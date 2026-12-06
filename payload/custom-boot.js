(async () => {
  if (document.getElementById('kimi-custom-splash')) return;

  const root = document.documentElement;
  const version = Date.now();
  const defaults = {
    image: 'assets/dark-wallpaper.jpg',
    tone: 'auto',
    overlayOpacity: 0.45,
    sidebars: 'auto',
    contentSide: 'left',
    backgroundPosition: '62% center',
    chatBackground: 'image',
    chatOverlayOpacity: 0.72,
    chatBackgroundPosition: '50% center',
  };

  async function loadSettings() {
    try {
      const response = await fetch('/kimi-custom-ui/settings.json?v=' + version);
      if (!response.ok) throw new Error(String(response.status));
      const value = await response.json();
      return {
        image: typeof value.image === 'string' && /^assets\/[^?#]+$/.test(value.image) && !value.image.includes('..')
          ? value.image
          : defaults.image,
        tone: ['auto', 'dark', 'light'].includes(value.tone) ? value.tone : defaults.tone,
        overlayOpacity: Number.isFinite(value.overlayOpacity)
          ? Math.min(0.85, Math.max(0, value.overlayOpacity))
          : defaults.overlayOpacity,
        sidebars: ['auto', 'off'].includes(value.sidebars) ? value.sidebars : defaults.sidebars,
        contentSide: ['left', 'right'].includes(value.contentSide) ? value.contentSide : defaults.contentSide,
        backgroundPosition: typeof value.backgroundPosition === 'string' && /^[\d%a-z ]+$/i.test(value.backgroundPosition)
          ? value.backgroundPosition
          : defaults.backgroundPosition,
        chatBackground: ['image', 'color'].includes(value.chatBackground) ? value.chatBackground : defaults.chatBackground,
        chatOverlayOpacity: Number.isFinite(value.chatOverlayOpacity)
          ? Math.min(0.95, Math.max(0, value.chatOverlayOpacity))
          : defaults.chatOverlayOpacity,
        chatBackgroundPosition: typeof value.chatBackgroundPosition === 'string' && /^[\d%a-z ]+$/i.test(value.chatBackgroundPosition)
          ? value.chatBackgroundPosition
          : defaults.chatBackgroundPosition,
      };
    } catch {
      return { ...defaults };
    }
  }

  const settings = await loadSettings();
  const imagePath = '/kimi-custom-ui/' + settings.image;
  const imageUrl = imagePath + '?v=' + version;
  root.style.setProperty('--kimi-home-image', `url("${encodeURI(imageUrl)}")`);
  root.style.setProperty('--kimi-home-position', settings.backgroundPosition);
  root.style.setProperty('--kimi-overlay-opacity', String(settings.overlayOpacity));
  root.style.setProperty('--kimi-chat-position', settings.chatBackgroundPosition);
  root.dataset.kimiChatBackground = settings.chatBackground;
  root.dataset.kimiContentSide = settings.contentSide;
  root.dataset.kimiSidebars = settings.sidebars;
  root.dataset.kimiImageTone = settings.tone === 'light' ? 'light' : 'dark';

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = '/kimi-custom-ui/custom-ui.css?v=' + version;
  document.head.appendChild(stylesheet);

  const splash = document.createElement('div');
  splash.id = 'kimi-custom-splash';
  splash.setAttribute('role', 'status');
  splash.setAttribute('aria-label', 'Kimi Code 正在启动，点击或按任意键跳过动画');
  splash.innerHTML = `
    <div class="kimi-splash__wallpaper"></div>
    <div class="kimi-splash__veil"></div>
    <div class="kimi-splash__content">
      <div class="kimi-splash__emblem" aria-hidden="true">
        <svg class="kimi-splash__orbit" viewBox="0 0 104 104">
          <circle class="kimi-splash__orbit-circle" cx="52" cy="52" r="49"></circle>
          <path class="kimi-splash__orbit-star" d="M52 0l2.2 5.8L60 8l-5.8 2.2L52 16l-2.2-5.8L44 8l5.8-2.2z"></path>
          <circle class="kimi-splash__orbit-star" cx="98" cy="62" r="2"></circle>
        </svg>
        <div class="kimi-splash__moon"></div>
        <span class="kimi-splash__letter">K</span>
      </div>
      <div class="kimi-splash__wordmark">KIMI CODE</div>
      <div class="kimi-splash__subtitle">让灵感，循星而来</div>
      <div class="kimi-splash__progress" aria-hidden="true"></div>
    </div>
    <div class="kimi-splash__skip">点击任意处继续</div>
  `;

  let leaving = false;
  let removalTimer;
  let displayTimer;

  const remove = () => {
    splash.remove();
    document.removeEventListener('keydown', dismiss, true);
  };

  function dismiss() {
    if (leaving) return;
    leaving = true;
    clearTimeout(displayTimer);
    splash.classList.add('is-leaving');
    removalTimer = window.setTimeout(remove, 460);
  }

  splash.addEventListener('pointerdown', dismiss);
  document.addEventListener('keydown', dismiss, true);
  document.documentElement.appendChild(splash);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  displayTimer = window.setTimeout(dismiss, reducedMotion.matches ? 250 : 1750);
  window.addEventListener('pagehide', () => {
    clearTimeout(displayTimer);
    clearTimeout(removalTimer);
  }, { once: true });

  const channelLuminance = (value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (color) => 0.2126 * channelLuminance(color[0])
    + 0.7152 * channelLuminance(color[1])
    + 0.0722 * channelLuminance(color[2]);
  const mix = (a, b, amount) => a.map((value, index) => value + (b[index] - value) * amount);
  const css = (color) => `rgb(${color.map((value) => Math.round(value)).join(', ')})`;
  const rgba = (color, alpha) => `rgba(${color.map((value) => Math.round(value)).join(', ')}, ${alpha})`;
  const contrast = (a, b) => {
    const high = Math.max(luminance(a), luminance(b));
    const low = Math.min(luminance(a), luminance(b));
    return (high + 0.05) / (low + 0.05);
  };

  async function analyzeImage() {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('壁纸加载失败'));
      image.src = imageUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 54;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const luminosities = [];
    const regions = { left: [], right: [] };
    let luminosityTotal = 0;

    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index + 3] < 128) continue;
      const color = [pixels[index], pixels[index + 1], pixels[index + 2]];
      const pixelIndex = index / 4;
      const x = pixelIndex % canvas.width;
      const value = luminance(color);
      luminosities.push(value);
      luminosityTotal += value;
      if (x < 14) regions.left.push(color);
      if (x >= canvas.width - 14) regions.right.push(color);
    }

    luminosities.sort((a, b) => a - b);
    const mean = luminosityTotal / luminosities.length;
    const median = luminosities[Math.floor(luminosities.length / 2)];
    const average = (colors) => {
      const total = colors.reduce((sum, color) => sum.map((value, index) => value + color[index]), [0, 0, 0]);
      return total.map((value) => value / colors.length);
    };
    return {
      score: mean * 0.6 + median * 0.4,
      tone: mean * 0.6 + median * 0.4 >= 0.32 ? 'light' : 'dark',
      left: average(regions.left),
      right: average(regions.right),
    };
  }

  let analysis;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function resolvedTheme() {
    const preference = root.dataset.colorScheme;
    return preference === 'dark' || (preference !== 'light' && systemDark.matches) ? 'dark' : 'light';
  }

  function ensureContrast(background, foreground, theme) {
    const neutral = theme === 'dark' ? [10, 14, 27] : [250, 250, 252];
    let result = mix(background, neutral, 0.18);
    for (let attempt = 0; contrast(result, foreground) < 4.5 && attempt < 16; attempt += 1) {
      result = mix(result, neutral, 0.14);
    }
    return result;
  }

  function applyPalette() {
    if (!analysis) return;
    const theme = resolvedTheme();
    const mismatch = analysis.tone !== theme;
    const overlay = theme === 'dark' ? [0, 0, 0] : [255, 255, 255];
    const foreground = theme === 'dark' ? [246, 246, 250] : [27, 29, 36];
    const backgrounds = {};

    for (const side of ['left', 'right']) {
      const sampled = mismatch ? mix(analysis[side], overlay, settings.overlayOpacity) : analysis[side];
      const background = ensureContrast(sampled, foreground, theme);
      backgrounds[side] = background;
      const surface = mix(background, [255, 255, 255], theme === 'dark' ? 0.055 : 0.3);
      const raised = mix(background, [255, 255, 255], theme === 'dark' ? 0.1 : 0.5);
      const sunken = mix(background, [0, 0, 0], theme === 'dark' ? 0.12 : 0.045);
      root.style.setProperty(`--kimi-${side}-bg`, css(background));
      root.style.setProperty(`--kimi-${side}-surface`, css(surface));
      root.style.setProperty(`--kimi-${side}-raised`, css(raised));
      root.style.setProperty(`--kimi-${side}-sunken`, css(sunken));
      root.style.setProperty(`--kimi-${side}-text`, css(foreground));
      root.style.setProperty(`--kimi-${side}-muted`, css(mix(foreground, background, 0.35)));
      root.style.setProperty(`--kimi-${side}-faint`, css(mix(foreground, background, 0.5)));
      root.style.setProperty(`--kimi-${side}-line`, rgba(foreground, theme === 'dark' ? 0.15 : 0.18));
      root.style.setProperty(`--kimi-${side}-line-strong`, rgba(foreground, 0.28));
      root.style.setProperty(`--kimi-${side}-hover`, rgba(foreground, 0.07));
      root.style.setProperty(`--kimi-${side}-active`, rgba(foreground, 0.11));
    }

    const leftLuminance = luminance(backgrounds.left);
    const rightLuminance = luminance(backgrounds.right);
    const sidebarBase = theme === 'dark'
      ? (leftLuminance < rightLuminance ? backgrounds.left : backgrounds.right)
      : (leftLuminance > rightLuminance ? backgrounds.left : backgrounds.right);
    const center = mix(sidebarBase, theme === 'dark' ? [3, 6, 14] : [255, 255, 255], theme === 'dark' ? 0.32 : 0.58);
    const centerSurface = mix(center, [255, 255, 255], theme === 'dark' ? 0.06 : 0.35);
    const centerRaised = mix(center, [255, 255, 255], theme === 'dark' ? 0.12 : 0.55);
    const centerSunken = mix(center, [0, 0, 0], theme === 'dark' ? 0.12 : 0.04);
    root.style.setProperty('--kimi-chat-bg', css(center));
    root.style.setProperty('--kimi-chat-surface', css(centerSurface));
    root.style.setProperty('--kimi-chat-raised', css(centerRaised));
    root.style.setProperty('--kimi-chat-sunken', css(centerSunken));
    root.style.setProperty('--kimi-chat-text', css(foreground));
    root.style.setProperty('--kimi-chat-muted', css(mix(foreground, center, 0.35)));
    root.style.setProperty('--kimi-chat-faint', css(mix(foreground, center, 0.5)));
    root.style.setProperty('--kimi-chat-line', rgba(foreground, theme === 'dark' ? 0.15 : 0.18));
    root.style.setProperty('--kimi-chat-line-strong', rgba(foreground, 0.28));
    root.style.setProperty('--kimi-chat-hover', rgba(foreground, 0.07));
    root.style.setProperty('--kimi-chat-active', rgba(foreground, 0.11));
    root.style.setProperty('--kimi-chat-overlay', rgba(center, settings.chatOverlayOpacity));
    root.dataset.kimiPalette = 'ready';
    root.dataset.kimiImageScore = analysis.score.toFixed(3);
  }

  function updateTheme() {
    root.dataset.kimiResolvedTheme = resolvedTheme();
    if (analysis) {
      root.dataset.kimiImageTone = analysis.tone;
      applyPalette();
    }
  }

  updateTheme();
  new MutationObserver(updateTheme).observe(root, { attributes: true, attributeFilter: ['data-color-scheme'] });
  systemDark.addEventListener('change', updateTheme);

  try {
    analysis = await analyzeImage();
    if (settings.tone !== 'auto') analysis.tone = settings.tone;
    updateTheme();
  } catch (error) {
    console.warn('Kimi 自定义壁纸分析失败，已保留原生侧栏。', error);
  }
})();
