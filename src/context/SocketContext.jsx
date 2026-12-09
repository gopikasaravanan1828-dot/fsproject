import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { connectSocket, disconnectSocket } from '../services/socket';
import api from '../services/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastEvent, setLastEvent] = useState(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore if unauthenticated
    }
  }, [user]);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setSocket(null);
      return;
    }

    const s = connectSocket();
    setSocket(s);

    const handleNewNotification = (notif) => {
      setUnreadCount((prev) => prev + 1);
      setLastEvent({ type: 'notification:new', payload: notif, ts: Date.now() });
      if (notif?.title) {
        toast.info(notif.title);
      }
    };

    const handleBookingCreated = (booking) => {
      setLastEvent({ type: 'booking:created', payload: booking, ts: Date.now() });
    };

    const handleBookingUpdated = (booking) => {
      setLastEvent({ type: 'booking:updated', payload: booking, ts: Date.now() });
    };

    const handleAvailabilityUpdated = (payload) => {
      setLastEvent({ type: 'availability:updated', payload, ts: Date.now() });
    };

    s.on('notification:new', handleNewNotification);
    s.on('booking:created', handleBookingCreated);
    s.on('booking:updated', handleBookingUpdated);
    s.on('availability:updated', handleAvailabilityUpdated);

    // Polling fallback every 30s in case Socket.IO is unavailable
    const pollInterval = setInterval(fetchUnreadCount, 30000);

    return () => {
      s.off('notification:new', handleNewNotification);
      s.off('booking:created', handleBookingCreated);
      s.off('booking:updated', handleBookingUpdated);
      s.off('availability:updated', handleAvailabilityUpdated);
      clearInterval(pollInterval);
    };
  }, [user, toast, fetchUnreadCount]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        unreadCount,
        setUnreadCount,
        refreshUnreadCount: fetchUnreadCount,
        lastEvent,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
