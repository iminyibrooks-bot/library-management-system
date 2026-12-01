import { createContext, useContext, useEffect, useReducer } from 'react';

const STORAGE_KEY = 'readingList';

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      if (state.some((b) => b.id === action.payload.id)) return state;
      return [...state, action.payload];
    case 'REMOVE_BOOK':
      return state.filter((b) => b.id !== action.payload);
    case 'CLEAR_LIST':
      return [];
    default:
      return state;
  }
}

function loadList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const [list, dispatch] = useReducer(reducer, [], loadList);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable, ignore */
    }
  }, [list]);

  const value = {
    list,
    count: list.length,
    addBook: (book) => dispatch({ type: 'ADD_BOOK', payload: book }),
    removeBook: (id) => dispatch({ type: 'REMOVE_BOOK', payload: id }),
    clearList: () => dispatch({ type: 'CLEAR_LIST' }),
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext);
  if (!ctx) {
    throw new Error('useReadingList must be used inside ReadingListProvider');
  }
  return ctx;
}
