import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";

export type Option = { value: string; label: string };

export function Dropdown({ label, value, options, invalid, onChange }: { label: string; value: string; options: Option[]; invalid?: boolean; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);
  // A saved value outside the list is still shown.
  const text = selected?.label ?? (value || "-");

  useEffect(() => {
    if (!open) return;
    const menu = list.current!;
    // Open upwards when there is no room below.
    const { bottom } = trigger.current!.getBoundingClientRect();
    setAbove(bottom + menu.offsetHeight + 8 > window.innerHeight);
    (menu.querySelector<HTMLElement>("[aria-selected='true']") ?? menu.querySelector<HTMLElement>("[role='option']"))?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") { event.preventDefault(); close(); return; }
    if (event.key === "Tab") { setOpen(false); return; }
    const items = [...list.current!.querySelectorAll<HTMLElement>("[role='option']")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? at + 1 : event.key === "ArrowUp" ? at - 1 : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  };

  return (
    <div ref={root} className="dropdown" onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className={value ? "field dropdown-btn is-set" : "field dropdown-btn"} aria-haspopup="listbox" data-invalid={invalid || undefined} aria-expanded={open} aria-label={`${label}: ${value ? text : "not chosen"}`} onClick={() => setOpen(!open)}>
        {text}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div ref={list} role="listbox" aria-label={label} className={above ? "dropdown-list is-above" : "dropdown-list"}>
          {options.map((option) => (
            <button key={option.value} type="button" role="option" tabIndex={-1} aria-selected={option.value === value} onClick={() => { onChange(option.value); close(); }}>
              <b>{option.label}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
