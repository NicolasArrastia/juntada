import { useId, useState, type FormEvent } from "react";
import type { Person } from "../../types";
import { nextPersonColor } from "../../lib/colors";
import { ColorSwatches, Field } from "../ui/fields";
import { Button } from "../ui/primitives";
import { Modal } from "../ui/Modal";

interface PersonEditorProps {
  person?: Person;
  defaultColor: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}

export function PersonEditor({
  person,
  defaultColor,
  onClose,
  onSave,
}: PersonEditorProps) {
  const formId = useId();
  const [name, setName] = useState(person?.name ?? "");
  const [color, setColor] = useState(person?.color ?? defaultColor);
  const [showError, setShowError] = useState(false);
  const isEditing = Boolean(person);
  const nameInvalid = name.trim().length === 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setShowError(true);
    if (nameInvalid) return;
    onSave(name.trim(), color);
  };

  return (
    <Modal
      title={isEditing ? "Editar persona" : "Agregar persona"}
      description={
        person?.isSelf
          ? "Así aparecés vos en el calendario."
          : "Sumá a alguien para cruzar sus horarios con los tuyos."
      }
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form={formId}>
            {isEditing ? "Guardar cambios" : "Agregar persona"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="form-stack"
        onSubmit={handleSubmit}
        noValidate
      >
        <Field
          label="Nombre"
          htmlFor="person-name"
          error={showError && nameInvalid ? "Escribí un nombre." : undefined}
          hint="Máximo 40 caracteres."
        >
          <input
            id="person-name"
            className="input"
            value={name}
            maxLength={40}
            placeholder="Ejemplo: Ana"
            data-autofocus
            aria-invalid={showError && nameInvalid}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field
          label="Color"
          labelAsGroup
          hint="Sirve para reconocer a esta persona en las listas y avatares."
        >
          <ColorSwatches value={color} onChange={setColor} />
        </Field>
      </form>
    </Modal>
  );
}

export function defaultPersonColor(people: Person[]): string {
  return nextPersonColor(people);
}
