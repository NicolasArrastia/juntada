import { useEffect, useRef, useState } from "react";
import type {
  AppData,
  CalendarEvent,
  EventDraft,
  Person,
  SharedCalendar,
} from "../types";
import { compareByStart } from "../lib/events";
import { newId } from "../lib/id";
import {
  clearAppStorage,
  createInitialData,
  loadAppData,
  saveAppData,
} from "../lib/storage";

export interface PersonInput {
  name: string;
  color: string;
}

export type AppDataApi = ReturnType<typeof useAppData>;

export function useAppData() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [saveFailed, setSaveFailed] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = saveAppData(data);
      setSaveFailed(!saved);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [data]);

  useEffect(() => {
    const handlePageHide = () => {
      saveAppData(dataRef.current);
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, []);

  const addPerson = (input: PersonInput): string => {
    const id = newId();
    const person: Person = {
      id,
      originId: id,
      name: input.name.trim().slice(0, 40),
      color: input.color,
      isSelf: false,
      visible: true,
      events: [],
    };
    setData((current) => ({
      ...current,
      people: [...current.people, person],
    }));
    return id;
  };

  const updatePerson = (
    personId: string,
    patch: Partial<Pick<Person, "name" | "color" | "visible">>,
  ) => {
    setData((current) => ({
      ...current,
      people: current.people.map((person) =>
        person.id === personId ? { ...person, ...patch } : person,
      ),
    }));
  };

  const deletePerson = (personId: string) => {
    setData((current) => ({
      ...current,
      people: current.people.filter(
        (person) => person.id !== personId || person.isSelf,
      ),
    }));
  };

  const addEvent = (personId: string, draft: EventDraft) => {
    const event: CalendarEvent = {
      id: newId(),
      ...(draft.title.trim() ? { title: draft.title.trim().slice(0, 80) } : {}),
      status: draft.status,
      schedule: draft.schedule,
    };
    setData((current) => ({
      ...current,
      people: current.people.map((person) =>
        person.id === personId
          ? { ...person, events: [...person.events, event] }
          : person,
      ),
    }));
  };

  const updateEvent = (
    personId: string,
    eventId: string,
    draft: EventDraft,
  ) => {
    setData((current) => ({
      ...current,
      people: current.people.map((person) => {
        if (person.id !== personId) return person;
        return {
          ...person,
          events: person.events.map((event) =>
            event.id === eventId
              ? {
                  ...event,
                  title: draft.title.trim()
                    ? draft.title.trim().slice(0, 80)
                    : undefined,
                  status: draft.status,
                  schedule: draft.schedule,
                }
              : event,
          ),
        };
      }),
    }));
  };

  const deleteEvent = (personId: string, eventId: string) => {
    setData((current) => ({
      ...current,
      people: current.people.map((person) =>
        person.id === personId
          ? {
              ...person,
              events: person.events.filter((event) => event.id !== eventId),
            }
          : person,
      ),
    }));
  };

  const importCalendar = (
    calendar: SharedCalendar,
    name: string,
    color: string,
  ): string => {
    const id = newId();
    const person: Person = {
      id,
      originId: calendar.id,
      name: name.trim().slice(0, 40) || "Calendario",
      color,
      isSelf: false,
      visible: true,
      events: calendar.events.map((event) => ({
        id: newId(),
        ...(event.title ? { title: event.title } : {}),
        status: event.status,
        schedule: event.schedule,
      })),
    };
    setData((current) => ({
      ...current,
      people: [...current.people, person],
    }));
    return id;
  };

  const replaceImportedEvents = (
    personId: string,
    calendar: SharedCalendar,
  ) => {
    setData((current) => ({
      ...current,
      people: current.people.map((person) =>
        person.id === personId
          ? {
              ...person,
              events: calendar.events.map((event) => ({
                id: newId(),
                ...(event.title ? { title: event.title } : {}),
                status: event.status,
                schedule: event.schedule,
              })),
            }
          : person,
      ),
    }));
  };

  const resetAll = () => {
    clearAppStorage();
    setData(createInitialData());
    setSaveFailed(false);
  };

  const sortedEvents = (events: CalendarEvent[]): CalendarEvent[] =>
    [...events].sort(compareByStart);

  return {
    data,
    saveFailed,
    addPerson,
    updatePerson,
    deletePerson,
    addEvent,
    updateEvent,
    deleteEvent,
    importCalendar,
    replaceImportedEvents,
    resetAll,
    sortedEvents,
  };
}
