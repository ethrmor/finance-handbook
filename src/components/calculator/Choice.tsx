import { useId } from "react"
import { cn } from "@/lib/utils"

interface ChoiceProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  hint?: string
  className?: string
}

/** Pick one of a few. Native radios, so arrow keys and screen readers just work. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  hint,
  className,
}: ChoiceProps<T>) {
  const name = useId()
  return (
    <fieldset
      className={className}
      aria-describedby={hint ? `${name}-hint` : undefined}
    >
      <legend className="mb-2 text-sm">{label}</legend>
      <div className="flex rounded-lg bg-foreground/8 p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-2 py-1.5 text-center text-sm leading-tight transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-primary",
              o.value === value
                ? "bg-background font-medium text-foreground ring-1 ring-foreground/15"
                : "text-tool-ink hover:text-foreground"
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${name}-hint`} className="mt-1.5 text-sm text-tool-ink">
          {hint}
        </p>
      )}
    </fieldset>
  )
}
