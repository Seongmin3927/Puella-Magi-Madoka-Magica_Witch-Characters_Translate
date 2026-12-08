import { useCallback, useEffect, useRef, useState } from 'react';

const REVERSE_INPUT_ID = 'reverse-latin-input';

/**
 * Resolves a physical keyboard event into a Witch Rune character (A-Z, 0-9, Ä/Ö/Ü/ß).
 * Uses e.key first (supporting German diacritics), then falls back to e.code
 * (KeyA-Z, Digit0-9, Numpad0-9) so typing works seamlessly even when OS IME is in Korean mode.
 */
export function resolvePhysicalRuneKey(event) {
  if (['Ä', 'ä', 'Ö', 'ö', 'Ü', 'ü', 'ß', 'ẞ'].includes(event.key)) {
    return event.key === 'ß' || event.key === 'ẞ' ? 'ß' : event.key.toUpperCase();
  }
  if (/^[a-zA-Z0-9]$/.test(event.key)) {
    return event.key.toUpperCase();
  }
  if (/^Key([A-Z])$/.test(event.code)) {
    return event.code.slice(3);
  }
  if (/^Digit([0-9])$/.test(event.code)) {
    return event.code.slice(5);
  }
  if (/^Numpad([0-9])$/.test(event.code)) {
    return event.code.slice(6);
  }
  return null;
}

function isEditableElement(el) {
  if (!el) return false;
  const tag = (el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/**
 * Synchronizes physical keyboard input with Witch Rune reverse decoding & virtual keycap highlights.
 *
 * - Yields completely when disabled, when a modal is open, or when modifier shortcuts (Ctrl/Alt/Meta) are pressed.
 * - If focus is inside #reverse-latin-input, delegates character insertion/deletion to the native <input>
 *   (preventing double typing and preserving cursor/paste) while still triggering visual keycap highlights
 *   and running decode on Enter.
 * - If focus is outside text inputs in decode mode, directly appends runes, handles Space/Backspace/Escape/Enter,
 *   and lights up matching virtual keycaps in real time.
 */
export function useRuneKeyboardSync({
  enabled,
  onRuneKey,
  onSpace,
  onBackspace,
  onClear,
  onDecode,
}) {
  const [activeKey, setActiveKey] = useState(null);
  const timerRef = useRef(null);

  // Keep latest callbacks in refs so the window listener stays stable without stale closures
  const callbacksRef = useRef({ onRuneKey, onSpace, onBackspace, onClear, onDecode });
  useEffect(() => {
    callbacksRef.current = { onRuneKey, onSpace, onBackspace, onClear, onDecode };
  }, [onRuneKey, onSpace, onBackspace, onClear, onDecode]);

  const flashKey = useCallback((keyId) => {
    setActiveKey(keyId);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setActiveKey(null);
      timerRef.current = null;
    }, 170);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setActiveKey(null);
      return undefined;
    }

    const handleKeyDown = (event) => {
      // Never intercept browser / OS modifier shortcuts (Ctrl+C, Ctrl+V, Cmd+R, Alt+Tab, etc.)
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const activeEl = document.activeElement;
      const inReverseInput = activeEl?.id === REVERSE_INPUT_ID;

      // Yield to any other input, textarea, select, or contentEditable element
      if (isEditableElement(activeEl) && !inReverseInput) {
        return;
      }

      const {
        onRuneKey: pushRune,
        onSpace: pushSpace,
        onBackspace: popRune,
        onClear: clearAll,
        onDecode: runDecode,
      } = callbacksRef.current;

      // Control keys: Enter -> Decode
      if (event.key === 'Enter') {
        // Ignore Enter on focused buttons so clicking buttons with Enter still works natively
        if (!inReverseInput && activeEl?.tagName?.toUpperCase() === 'BUTTON') {
          return;
        }
        event.preventDefault();
        flashKey('ENTER');
        runDecode();
        return;
      }

      // Escape -> Clear accumulated runes
      if (event.key === 'Escape') {
        event.preventDefault();
        flashKey('ESCAPE');
        clearAll();
        return;
      }

      // Backspace
      if (event.key === 'Backspace') {
        flashKey('BACKSPACE');
        if (!inReverseInput) {
          event.preventDefault();
          popRune();
        }
        return;
      }

      // Space
      if (event.code === 'Space' || event.key === ' ') {
        flashKey('SPACE');
        if (!inReverseInput) {
          event.preventDefault();
          pushSpace();
        }
        return;
      }

      // Alphanumeric & German special characters (supports Korean IME via e.code!)
      const runeChar = resolvePhysicalRuneKey(event);
      if (runeChar) {
        flashKey(runeChar);
        if (!inReverseInput) {
          event.preventDefault();
          pushRune(runeChar);
        }
      }
    };

    const handleKeyUp = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setActiveKey(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, flashKey]);

  return { activeKey, flashKey };
}
