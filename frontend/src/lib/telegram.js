const MOCK_USER = {
  id: 5137101785,
  first_name: 'Azizbek',
  last_name: '',
  username: 'azizbek_dev',
};

export function getTelegramWebApp() {
  if (typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp) {
    return window.Telegram.WebApp;
  }
  return null;
}

export function initTelegramApp() {
  const tg = getTelegramWebApp();
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#F7F8FA');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#F7F8FA');
    } catch {
      // Ignore outside Telegram
    }
  }
}

export function getTelegramUser() {
  const tg = getTelegramWebApp();
  const user = tg?.initDataUnsafe?.user;
  if (user && user.id) {
    return {
      telegram_id: Number(user.id),
      first_name: user.first_name || 'Guest',
      full_name: [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || 'Guest',
      username: user.username || null,
      language_code: user.language_code || 'uz',
      is_mock: false,
    };
  }
  // Fallback mock user for local browser testing
  return {
    telegram_id: MOCK_USER.id,
    first_name: MOCK_USER.first_name,
    full_name: [MOCK_USER.first_name, MOCK_USER.last_name].filter(Boolean).join(' ').trim(),
    username: MOCK_USER.username,
    language_code: 'uz',
    is_mock: true,
  };
}

export function hapticImpact(style = 'light') {
  const tg = getTelegramWebApp();
  try {
    tg?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    // ignore
  }
}

export function hapticNotification(type = 'success') {
  const tg = getTelegramWebApp();
  try {
    tg?.HapticFeedback?.notificationOccurred?.(type);
  } catch {
    // ignore
  }
}

export function setupBackButton(visible, onClick) {
  const tg = getTelegramWebApp();
  if (!tg?.BackButton) return () => {};
  try {
    if (visible) {
      tg.BackButton.show();
      tg.BackButton.onClick(onClick);
    } else {
      tg.BackButton.hide();
    }
  } catch {
    // ignore
  }
  return () => {
    try {
      tg.BackButton.offClick(onClick);
    } catch {
      // ignore
    }
  };
}
