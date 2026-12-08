import { forwardRef, ReactNode, ButtonHTMLAttributes } from 'react';
import { NavLink } from 'react-router-dom';

/**
 * Button
 *
 * Componente de botón reutilizable basado en Bootstrap.
 * Soporta todas las props estándar de un `<button>`, y permite pasar children personalizados.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.type="button"] - Tipo de botón (`button`, `submit`, etc.).
 * @param {string} [props.contentClassName] - Clases que reemplazan el estilo completo del botón.
 * @param {string} [props.className] - Clases adicionales (si no se usa `contentClassName`).
 * @param {React.ReactNode} props.children - Contenido interno del botón.
 * @param {...any} rest - Otras props estándar del botón (`onClick`, `disabled`, etc.).
 *
 * @example
 * <Button type="submit" className="btn-success">
 *   Guardar
 * </Button>
 */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  contentClassName?: string;
  className?: string;
  children: ReactNode;
  arrowNavigation?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      contentClassName = "",
      className = "",
      type = "button",
      children,
      arrowNavigation = false,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);

      if (!arrowNavigation || event.defaultPrevented) return;

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

      const container = event.currentTarget.parentElement;

      if (!container) return;

      const buttons = Array.from(
        container.querySelectorAll<HTMLButtonElement>(
          'button:not(:disabled):not([tabindex="-1"])'
        )
      );

      const currentIndex = buttons.indexOf(event.currentTarget);

      if (currentIndex === -1) return;

      const nextIndex =
        event.key === "ArrowRight"
          ? (currentIndex + 1) % buttons.length
          : (currentIndex - 1 + buttons.length) % buttons.length;

      event.preventDefault();
      buttons[nextIndex]?.focus();
    };

    return (
      <button
        ref={ref}
        type={type}
        className={contentClassName ? contentClassName : `btn ${className}`}
        onKeyDown={handleKeyDown}
        {...rest}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

export default Button;

/**
 * ButtonMenu
 *
 * Componente de botón vertical con ícono y texto, útil para accesos rápidos a secciones.
 * Usa `NavLink` de React Router para navegación interna.
 *
 * @component
 * @param {Object} props
 * @param {string} props.icon - Clase del ícono (ej. `"fa fa-cog"`).
 * @param {string} props.path - Ruta destino para navegar.
 * @param {string} props.title - Título principal del botón.
 * @param {string} props.category - Subcategoría o descripción adicional.
 *
 * @example
 * <ButtonMenu
 *   icon="fa fa-cube"
 *   path="/productos"
 *   title="Productos"
 *   category="Inventario"
 * />
 */

interface ButtonMenuProps {
  icon: string;
  path: string;
  title: string;
  category: string;
}

const ButtonMenu = ({ icon, path, title, category }: ButtonMenuProps) => {
  return (
    <NavLink
      to={path}
      className="flex flex-col items-center btn btn-link text-dark border-0"
    >
      <i className={`${icon} !text-4xl mb-2`}></i>
      <p className="text-base">{title}</p>
      <p className="text-sm text-primary">{category}</p>
    </NavLink>
  );
};

export { ButtonMenu };
