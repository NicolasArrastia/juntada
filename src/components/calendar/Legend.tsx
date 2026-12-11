import { useState } from "react";
import { IconChevronDown } from "../icons";
import { cx } from "../ui/primitives";

export function Legend() {
  const [open, setOpen] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(max-width: 760px)").matches,
  );

  return (
    <section className="legend" aria-label="Cómo leer los colores">
      <div className="legend__head">
        <button
          type="button"
          className="legend__toggle"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          Cómo leer los colores
          <IconChevronDown
            size={14}
            className={cx(
              "legend__chevron",
              open && "legend__chevron--open",
            )}
          />
        </button>
      </div>

      {open ? (
        <>
          <div className="legend__content">
            <span className="legend__item">
              <span
                className="legend__swatch legend__swatch--free"
                aria-hidden="true"
              />
              Todos libres
            </span>
            <span className="legend__item">
              <span
                className="legend__swatch legend__swatch--maybe"
                aria-hidden="true"
              />
              Hay inciertos
            </span>
            <span className="legend__item">
              <span
                className="legend__swatch legend__swatch--hard"
                aria-hidden="true"
              />
              Hay complicados
            </span>
            <span className="legend__item">
              <span
                className="legend__swatch legend__swatch--mixed"
                aria-hidden="true"
              />
              Inciertos y complicados
            </span>
            <span className="legend__item">
              <span
                className="legend__swatch legend__swatch--blocked"
                aria-hidden="true"
              />
              Alguien no puede
            </span>
          </div>
          <p className="legend__note">
            El calendario marca cuándo pueden todas las personas visibles. En la
            semana, 3/4 significa tres personas libres de cuatro.
          </p>
        </>
      ) : null}
    </section>
  );
}
