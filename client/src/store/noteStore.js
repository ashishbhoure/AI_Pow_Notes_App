import { create } from 'zustand';
import { notesAPI, sectionsAPI, searchAPI } from '../services/api';

const useNoteStore = create((set, get) => ({
  notes: [],
  sections: [],
  activeNote: null,
  activeSection: null,
  activeSubsection: null,
  loading: false,
  searchResults: null,
  stats: null,
  pagination: null,

  fetchNotes: async (params = {}) => {
    set({ loading: true });
    try {
      const section = get().activeSection;
      const subsection = get().activeSubsection;
      const queryParams = { ...params };

      if (section === '__favorites') {
        queryParams.favorite = 'true';
      } else if (section === '__recent') {
        queryParams.sort = 'created';
        queryParams.limit = 20;
      } else {
        if (section) queryParams.section = section;
        if (subsection) queryParams.subsection = subsection;
      }

      const { data } = await notesAPI.getAll(queryParams);
      set({ notes: data.data, pagination: data.pagination, loading: false, searchResults: null });
    } catch (error) {
      console.error('Failed to fetch notes:', error);
      set({ loading: false });
    }
  },

  fetchSections: async () => {
    try {
      const { data } = await sectionsAPI.getAll();
      set({ sections: data.data });
    } catch (error) {
      console.error('Failed to fetch sections:', error);
    }
  },

  fetchStats: async () => {
    try {
      const { data } = await notesAPI.getStats();
      set({ stats: data.data });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  },

  createNote: async (noteData) => {
    try {
      const { data } = await notesAPI.create(noteData);
      set((state) => ({ notes: [data.data, ...state.notes] }));
      return data.data;
    } catch (error) {
      console.error('Failed to create note:', error);
      throw error;
    }
  },

  updateNote: async (id, updates) => {
    try {
      const { data } = await notesAPI.update(id, updates);
      set((state) => ({
        notes: state.notes.map((n) => (n._id === id ? data.data : n)),
        activeNote: state.activeNote?._id === id ? data.data : state.activeNote
      }));
      return data.data;
    } catch (error) {
      console.error('Failed to update note:', error);
      throw error;
    }
  },

  deleteNote: async (id) => {
    try {
      await notesAPI.delete(id);
      set((state) => ({
        notes: state.notes.filter((n) => n._id !== id),
        activeNote: state.activeNote?._id === id ? null : state.activeNote
      }));
    } catch (error) {
      console.error('Failed to delete note:', error);
      throw error;
    }
  },

  setActiveNote: (note) => set({ activeNote: note }),

  setActiveSection: (section, subsection = null) => {
    set({ activeSection: section, activeSubsection: subsection, activeNote: null });
    get().fetchNotes();
  },

  clearFilters: () => {
    set({ activeSection: null, activeSubsection: null, searchResults: null });
    get().fetchNotes();
  },

  searchNotes: async (query, filters = {}) => {
    set({ loading: true });
    try {
      const { data } = await searchAPI.search({ q: query, ...filters });
      set({ searchResults: data.data, loading: false });
    } catch (error) {
      console.error('Search failed:', error);
      set({ loading: false });
    }
  },

  clearSearch: () => {
    set({ searchResults: null });
  },

  createSection: async (sectionData) => {
    try {
      const { data } = await sectionsAPI.create(sectionData);
      set((state) => ({ sections: [...state.sections, data.data] }));
      return data.data;
    } catch (error) {
      console.error('Failed to create section:', error);
      throw error;
    }
  },

  addSubsection: async (sectionId, subData) => {
    try {
      const { data } = await sectionsAPI.addSubsection(sectionId, subData);
      set((state) => ({
        sections: state.sections.map((s) => (s._id === sectionId ? data.data : s))
      }));
      return data.data;
    } catch (error) {
      console.error('Failed to add subsection:', error);
      throw error;
    }
  },

  deleteSection: async (id) => {
    try {
      await sectionsAPI.delete(id);
      set((state) => ({
        sections: state.sections.filter((s) => s._id !== id),
        activeSection: null,
        activeSubsection: null
      }));
    } catch (error) {
      console.error('Failed to delete section:', error);
      throw error;
    }
  },

  removeSubsection: async (sectionId, subId) => {
    try {
      const { data } = await sectionsAPI.removeSubsection(sectionId, subId);
      set((state) => ({
        sections: state.sections.map((s) => (s._id === sectionId ? data.data : s))
      }));
    } catch (error) {
      console.error('Failed to remove subsection:', error);
      throw error;
    }
  },

  addChild: async (sectionId, childData) => {
    try {
      const { data } = await sectionsAPI.addChild(sectionId, childData);
      set((state) => ({
        sections: state.sections.map((s) => (s._id === sectionId ? data.data : s))
      }));
      return data.data;
    } catch (error) {
      console.error('Failed to add child:', error);
      throw error;
    }
  },

  removeChild: async (sectionId, childId, path) => {
    try {
      const { data } = await sectionsAPI.removeChild(sectionId, childId, path);
      set((state) => ({
        sections: state.sections.map((s) => (s._id === sectionId ? data.data : s))
      }));
    } catch (error) {
      console.error('Failed to remove child:', error);
      throw error;
    }
  },
}));

export default useNoteStore;
