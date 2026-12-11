import { create } from 'zustand';
import { SEAT_MAP } from '../theatre/layout';

export type CameraMode = 'overview' | 'explore' | 'my-seat';

interface TheatreState {
  cameraMode: CameraMode;
  selectedSeatIds: string[];
  activeSeatId: string | null;
  hoveredSeatId: string | null;
  houseLightsOn: boolean;
  cameraResetTick: number;
  bookingModalOpen: boolean;

  setHoveredSeat: (seatId: string | null) => void;
  toggleSeat: (seatId: string) => void;
  removeSeat: (seatId: string) => void;
  focusSeatPerspective: (seatId: string) => void;
  setCameraMode: (mode: CameraMode) => void;
  resetOverviewCamera: () => void;
  toggleHouseLights: () => void;
  clearSelection: () => void;
  setBookingModalOpen: (open: boolean) => void;
}

export const useTheatreStore = create<TheatreState>((set, get) => ({
  cameraMode: 'overview',
  selectedSeatIds: [],
  activeSeatId: null,
  hoveredSeatId: null,
  houseLightsOn: true,
  cameraResetTick: 0,
  bookingModalOpen: false,

  setHoveredSeat: (seatId) => set({ hoveredSeatId: seatId }),

  toggleSeat: (seatId) => {
    const seat = SEAT_MAP[seatId];
    if (!seat || seat.occupied) return;

    const { selectedSeatIds, activeSeatId, cameraMode } = get();
    const isSelected = selectedSeatIds.includes(seatId);

    if (isSelected) {
      const nextIds = selectedSeatIds.filter((id) => id !== seatId);
      let nextActive = activeSeatId;
      let nextMode = cameraMode;

      if (activeSeatId === seatId) {
        nextActive = nextIds.length > 0 ? nextIds[nextIds.length - 1] : null;
      }
      if (nextIds.length === 0 && cameraMode === 'my-seat') {
        nextMode = 'overview';
      }

      set((state) => ({
        selectedSeatIds: nextIds,
        activeSeatId: nextActive,
        cameraMode: nextMode,
        cameraResetTick:
          nextMode === 'overview' && cameraMode !== 'overview'
            ? state.cameraResetTick + 1
            : state.cameraResetTick,
      }));
    } else {
      const nextIds = [...selectedSeatIds, seatId];
      // Sort naturally by row then seat number for clean A5 | A6 | A7 navigation
      nextIds.sort((a, b) => {
        const sa = SEAT_MAP[a];
        const sb = SEAT_MAP[b];
        if (!sa || !sb) return 0;
        if (sa.rowIndex !== sb.rowIndex) return sa.rowIndex - sb.rowIndex;
        return sa.number - sb.number;
      });

      set({
        selectedSeatIds: nextIds,
        activeSeatId: seatId,
        cameraMode: 'my-seat',
      });
    }
  },

  removeSeat: (seatId) => {
    const { selectedSeatIds, activeSeatId, cameraMode } = get();
    const nextIds = selectedSeatIds.filter((id) => id !== seatId);
    let nextActive = activeSeatId;
    let nextMode = cameraMode;

    if (activeSeatId === seatId) {
      nextActive = nextIds.length > 0 ? nextIds[nextIds.length - 1] : null;
    }
    if (nextIds.length === 0 && cameraMode === 'my-seat') {
      nextMode = 'overview';
    }

    set((state) => ({
      selectedSeatIds: nextIds,
      activeSeatId: nextActive,
      cameraMode: nextMode,
      cameraResetTick:
        nextMode === 'overview' && cameraMode !== 'overview'
          ? state.cameraResetTick + 1
          : state.cameraResetTick,
    }));
  },

  focusSeatPerspective: (seatId) => {
    const { selectedSeatIds } = get();
    if (!selectedSeatIds.includes(seatId)) return;
    set({
      activeSeatId: seatId,
      cameraMode: 'my-seat',
    });
  },

  setCameraMode: (mode) => {
    const { selectedSeatIds, activeSeatId } = get();
    if (mode === 'my-seat') {
      if (selectedSeatIds.length === 0) return;
      const targetSeat =
        activeSeatId && selectedSeatIds.includes(activeSeatId)
          ? activeSeatId
          : selectedSeatIds[selectedSeatIds.length - 1];
      set({
        cameraMode: 'my-seat',
        activeSeatId: targetSeat,
      });
      return;
    }

    if (mode === 'overview') {
      set((state) => ({
        cameraMode: 'overview',
        cameraResetTick: state.cameraResetTick + 1,
      }));
      return;
    }

    set({ cameraMode: mode });
  },

  resetOverviewCamera: () =>
    set((state) => ({
      cameraMode: 'overview',
      cameraResetTick: state.cameraResetTick + 1,
    })),

  toggleHouseLights: () =>
    set((state) => ({ houseLightsOn: !state.houseLightsOn })),

  clearSelection: () =>
    set((state) => ({
      selectedSeatIds: [],
      activeSeatId: null,
      cameraMode: state.cameraMode === 'my-seat' ? 'overview' : state.cameraMode,
      cameraResetTick:
        state.cameraMode === 'my-seat'
          ? state.cameraResetTick + 1
          : state.cameraResetTick,
    })),

  setBookingModalOpen: (open) => set({ bookingModalOpen: open }),
}));
