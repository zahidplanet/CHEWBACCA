"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { ChatMessage, DogProfile, VocabularyEntry } from "@/lib/types";
import {
  DEFAULT_DOG_NAME,
  MAX_STORED_MESSAGES,
  STORAGE_KEYS,
} from "@/lib/constants";
import { loadStored, saveStored } from "@/lib/storage";

export interface ChewMemoryState {
  profile: DogProfile;
  vocabulary: VocabularyEntry[];
  messages: ChatMessage[];
  hydrated: boolean;
}

type Action =
  | { type: "HYDRATE"; state: Omit<ChewMemoryState, "hydrated"> }
  | { type: "ADD_MESSAGE"; message: ChatMessage }
  | { type: "APPEND_CHUNK"; messageId: string; chunk: string }
  | { type: "FINISH_STREAM"; messageId: string }
  | { type: "SET_MESSAGE_TEXT"; messageId: string; text: string }
  | { type: "ADD_VOCABULARY"; entry: VocabularyEntry; messageId: string }
  | { type: "BUMP_VOCABULARY_USE"; entryIds: string[] }
  | { type: "UPDATE_PROFILE"; patch: Partial<DogProfile> }
  | { type: "CLEAR_MESSAGES" };

function freshProfile(): DogProfile {
  const now = Date.now();
  return {
    name: DEFAULT_DOG_NAME,
    personalityNotes: [],
    createdAt: now,
    updatedAt: now,
  };
}

const initialState: ChewMemoryState = {
  profile: freshProfile(),
  vocabulary: [],
  messages: [],
  hydrated: false,
};

function reducer(state: ChewMemoryState, action: Action): ChewMemoryState {
  switch (action.type) {
    case "HYDRATE":
      return { ...action.state, hydrated: true };
    case "ADD_MESSAGE":
      return {
        ...state,
        messages: [...state.messages, action.message].slice(-MAX_STORED_MESSAGES),
      };
    case "APPEND_CHUNK":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.messageId ? { ...m, text: m.text + action.chunk } : m
        ),
      };
    case "FINISH_STREAM":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.messageId ? { ...m, streaming: false } : m
        ),
      };
    case "SET_MESSAGE_TEXT":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.messageId ? { ...m, text: action.text } : m
        ),
      };
    case "ADD_VOCABULARY":
      return {
        ...state,
        vocabulary: [...state.vocabulary, action.entry],
        messages: state.messages.map((m) =>
          m.id === action.messageId
            ? { ...m, correctedByEntryId: action.entry.id }
            : m
        ),
      };
    case "BUMP_VOCABULARY_USE": {
      const ids = new Set(action.entryIds);
      return {
        ...state,
        vocabulary: state.vocabulary.map((v) =>
          ids.has(v.id) ? { ...v, useCount: v.useCount + 1 } : v
        ),
      };
    }
    case "UPDATE_PROFILE":
      return {
        ...state,
        profile: { ...state.profile, ...action.patch, updatedAt: Date.now() },
      };
    case "CLEAR_MESSAGES":
      return { ...state, messages: [] };
    default:
      return state;
  }
}

/** Chewbacca's whole memory: profile + learned vocabulary + chat log, persisted to localStorage. */
export function useChewMemory() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    dispatch({
      type: "HYDRATE",
      state: {
        profile: loadStored<DogProfile>(STORAGE_KEYS.profile, freshProfile()),
        vocabulary: loadStored<VocabularyEntry[]>(STORAGE_KEYS.vocabulary, []),
        // streaming flags never survive a reload
        messages: loadStored<ChatMessage[]>(STORAGE_KEYS.messages, []).map(
          (m) => ({ ...m, streaming: false })
        ),
      },
    });
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    saveStored(STORAGE_KEYS.profile, state.profile);
  }, [state.hydrated, state.profile]);

  useEffect(() => {
    if (!state.hydrated) return;
    saveStored(STORAGE_KEYS.vocabulary, state.vocabulary);
  }, [state.hydrated, state.vocabulary]);

  useEffect(() => {
    if (!state.hydrated) return;
    // don't persist mid-stream churn; the FINISH_STREAM dispatch lands the final text
    if (state.messages.some((m) => m.streaming)) return;
    saveStored(STORAGE_KEYS.messages, state.messages);
  }, [state.hydrated, state.messages]);

  const addMessage = useCallback((message: ChatMessage) => {
    dispatch({ type: "ADD_MESSAGE", message });
  }, []);
  const appendChunk = useCallback((messageId: string, chunk: string) => {
    dispatch({ type: "APPEND_CHUNK", messageId, chunk });
  }, []);
  const finishStream = useCallback((messageId: string) => {
    dispatch({ type: "FINISH_STREAM", messageId });
  }, []);
  const setMessageText = useCallback((messageId: string, text: string) => {
    dispatch({ type: "SET_MESSAGE_TEXT", messageId, text });
  }, []);
  const addVocabulary = useCallback(
    (entry: VocabularyEntry, messageId: string) => {
      dispatch({ type: "ADD_VOCABULARY", entry, messageId });
    },
    []
  );
  const bumpVocabularyUse = useCallback((entryIds: string[]) => {
    dispatch({ type: "BUMP_VOCABULARY_USE", entryIds });
  }, []);
  const updateProfile = useCallback((patch: Partial<DogProfile>) => {
    dispatch({ type: "UPDATE_PROFILE", patch });
  }, []);
  const clearMessages = useCallback(() => {
    dispatch({ type: "CLEAR_MESSAGES" });
  }, []);

  return {
    ...state,
    addMessage,
    appendChunk,
    finishStream,
    setMessageText,
    addVocabulary,
    bumpVocabularyUse,
    updateProfile,
    clearMessages,
  };
}

export type ChewMemory = ReturnType<typeof useChewMemory>;
