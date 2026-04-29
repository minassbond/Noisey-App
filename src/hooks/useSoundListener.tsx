import { useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './useAuth';
import { SOUNDS } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import React from 'react';

export function useSoundListener(onNewSound: (soundId: string, fromName: string) => void) {
  const { user } = useAuth();
  const lastProcessedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'soundEvents'),
      where('toUid', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(1)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          const eventId = change.doc.id;

          // Prevent playing old sounds on first load
          if (!lastProcessedRef.current) {
            lastProcessedRef.current = eventId;
            return;
          }

          if (eventId !== lastProcessedRef.current) {
            lastProcessedRef.current = eventId;
            onNewSound(data.soundId, data.fromName || 'Someone');
          }
        }
      });
    }, (error) => {
      console.error("Firestore Listen Error:", error);
    });

    return unsubscribe;
  }, [user, onNewSound]);
}
