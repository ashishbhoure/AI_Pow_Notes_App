import { create } from 'zustand';

const useUIStore = create((set) => ({
  sidebarOpen: true,
  chatPanelOpen: false,
  editorMode: false,
  searchOpen: false,
  createModalOpen: false,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleChatPanel: () => set((s) => ({ chatPanelOpen: !s.chatPanelOpen })),
  setEditorMode: (mode) => set({ editorMode: mode }),
  toggleSearch: () => set((s) => ({ searchOpen: !s.searchOpen })),
  setCreateModalOpen: (open) => set({ createModalOpen: open }),
  closePanels: () => set({ chatPanelOpen: false, searchOpen: false }),
}));

export default useUIStore;
