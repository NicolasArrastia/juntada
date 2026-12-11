import { useEffect, useState } from "react";
import type { Person } from "../../types";
import { plural } from "../../lib/date";
import { copyText } from "../../lib/clipboard";
import {
  buildShareUrl,
  encodeSharedCalendar,
} from "../../lib/share";
import { Avatar, Button, Switch } from "../ui/primitives";
import { Modal } from "../ui/Modal";
import { Field as FormField } from "../ui/fields";
import {
  IconAlert,
  IconCheck,
  IconChevronRight,
  IconCopy,
  IconInfo,
  IconLink,
  IconLock,
} from "../icons";

interface ShareSheetProps {
  people: Person[];
  initialPersonId?: string;
  onClose: () => void;
}

export function ShareSheet({
  people,
  initialPersonId,
  onClose,
}: ShareSheetProps) {
  const initialPerson =
    people.find((person) => person.id === initialPersonId) ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(
    initialPerson?.id ?? (people.length === 1 ? people[0]!.id : null),
  );
  const selectedPerson =
    people.find((person) => person.id === selectedId) ?? null;
  const [includeNames, setIncludeNames] = useState(true);
  const [shareName, setShareName] = useState(selectedPerson?.name ?? "");
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [nameError, setNameError] = useState(false);

  useEffect(() => {
    setLink(null);
    setCopied(false);
    setCopyFailed(false);
    setNameError(false);
  }, [includeNames, shareName, selectedId]);

  const choosePerson = (person: Person) => {
    setSelectedId(person.id);
    setShareName(person.name);
  };

  const handleCopy = async () => {
    if (!selectedPerson) return;
    const trimmed = shareName.trim();
    if (includeNames && !trimmed) {
      setNameError(true);
      return;
    }
    setNameError(false);
    const code = encodeSharedCalendar(selectedPerson, {
      includeNames,
      name: trimmed,
    });
    const nextLink = buildShareUrl(code);
    setLink(nextLink);
    const success = await copyText(nextLink);
    setCopied(success);
    setCopyFailed(!success);
  };

  const stepBack =
    !initialPerson && selectedPerson ? () => setSelectedId(null) : undefined;

  if (!selectedPerson) {
    return (
      <Modal
        title="Compartir calendario"
        description="Elegí qué calendario querés enviar. El link va a incluir sus actividades."
        onClose={onClose}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
        }
      >
        <div className="share-choice-list">
          {people.map((person, index) => (
            <button
              key={person.id}
              type="button"
              className="share-choice"
              onClick={() => choosePerson(person)}
              {...(index === 0 ? { "data-autofocus": true } : {})}
            >
              <Avatar name={person.name} color={person.color} />
              <span className="share-choice__text">
                <span className="share-choice__name">{person.name}</span>
                <span className="share-choice__meta">
                  {person.events.length}{" "}
                  {plural(
                    person.events.length,
                    "actividad",
                    "actividades",
                  )}
                  {person.isSelf ? " · Es tu calendario" : ""}
                </span>
              </span>
              <IconChevronRight size={17} />
            </button>
          ))}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title="Compartir calendario"
      description="El link viaja con el calendario adentro. No se sube a ningún servidor."
      onClose={onClose}
      onBack={stepBack}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          <Button variant="primary" onClick={handleCopy}>
            <IconCopy size={16} />
            {link ? "Copiar de nuevo" : "Copiar link"}
          </Button>
        </>
      }
    >
      <div className="form-stack">
        <div className="share-person">
          <Avatar name={selectedPerson.name} color={selectedPerson.color} />
          <div className="grow">
            <div className="share-person__name">{selectedPerson.name}</div>
            <div className="share-person__meta">
              {selectedPerson.events.length}{" "}
              {plural(
                selectedPerson.events.length,
                "actividad",
                "actividades",
              )}
            </div>
          </div>
          <span className="badge">Un calendario</span>
        </div>

        <div className="switch-row">
          <div className="switch-row__text">
            <span className="switch-row__title">Incluir nombres</span>
            <span className="switch-row__hint">
              {includeNames
                ? "Se comparten tu nombre y los títulos de las actividades."
                : "Solo se comparten los horarios y estados."}
            </span>
          </div>
          <Switch
            checked={includeNames}
            onChange={setIncludeNames}
            label="Incluir nombres y títulos de actividades"
          />
        </div>

        {includeNames ? (
          <FormField
            label="Nombre para compartir"
            htmlFor="share-name"
            error={nameError ? "Escribí un nombre para enviar." : undefined}
            hint="Así va a aparecer cuando abran el link. No cambia tu nombre local."
          >
            <input
              id="share-name"
              className="input"
              value={shareName}
              maxLength={40}
              placeholder={selectedPerson.name}
              data-autofocus
              aria-invalid={nameError}
              onChange={(event) => setShareName(event.target.value)}
            />
          </FormField>
        ) : null}

        <div className="share-preview">
          <span className="share-preview__kicker">Vista previa</span>
          <div className="share-preview__main">
            <Avatar
              name={includeNames ? shareName || selectedPerson.name : "?"}
              color={includeNames ? selectedPerson.color : "#D8F25D"}
            />
            <div>
              <div className="share-preview__name">
                {includeNames
                  ? shareName.trim() || selectedPerson.name
                  : "Calendario sin nombres"}
              </div>
              <div className="share-preview__meta">
                {selectedPerson.events.length}{" "}
                {plural(
                  selectedPerson.events.length,
                  "actividad",
                  "actividades",
                )}
                {includeNames
                  ? " con sus títulos"
                  : " · solo horarios y estados"}
              </div>
            </div>
          </div>
        </div>

        {selectedPerson.events.length === 0 ? (
          <div className="privacy-note">
            <IconInfo size={15} />
            Este calendario todavía no tiene actividades. El link se puede
            compartir igual.
          </div>
        ) : null}

        <div
          className={
            includeNames ? "import-warning" : "privacy-note"
          }
        >
          {includeNames ? (
            <>
              <IconAlert size={15} />
              <span>
                El link incluye tu nombre y los títulos de tus actividades.
                Cualquiera que lo tenga puede ver esa información y
                reenviarlo.
              </span>
            </>
          ) : (
            <>
              <IconLock size={15} />
              <span>
                Se comparten los horarios y estados, sin tu nombre ni los
                títulos de las actividades.
              </span>
            </>
          )}
        </div>

        {link ? (
          <div className="share-link-box">
            {copied ? (
              <div className="share-success" role="status">
                <IconCheck size={15} />
                Link copiado. Ya podés enviarlo.
              </div>
            ) : null}
            {copyFailed ? (
              <div className="field__error" role="alert">
                No pudimos copiarlo automáticamente. Seleccioná el link y
                copialo a mano.
              </div>
            ) : null}
            <FormField label="Link para compartir" htmlFor="share-link">
              <div className="share-link-row">
                <input
                  id="share-link"
                  className="input"
                  readOnly
                  value={link}
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label="Link para compartir"
                />
              </div>
            </FormField>
          </div>
        ) : (
          <div className="privacy-note">
            <IconLink size={15} />
            El código se genera al copiar. Si el link es muy largo, igual
            funciona: es todo el calendario comprimido.
          </div>
        )}
      </div>
    </Modal>
  );
}
