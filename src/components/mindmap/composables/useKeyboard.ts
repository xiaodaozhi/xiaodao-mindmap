type Command = () => void | boolean;

export function useKeyboard(commands: Record<string, Command>) {
  return (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.altKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest('input,textarea,button,select,[contenteditable=true],[role=button]')) return;
    const mod = event.ctrlKey || event.metaKey;
    let key = event.key;
    if (mod) {
      const letter = key.toLowerCase();
      if (event.shiftKey && letter !== 'z') return;
      key = event.shiftKey ? 'Mod+Shift+z' : 'Mod+' + letter;
    } else if (event.shiftKey) {
      return;
    }
    const action = commands[key];
    if (action && action() !== false) event.preventDefault();
  };
}
