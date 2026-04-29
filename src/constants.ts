export interface Sound {
  id: string;
  name: string;
  url: string;
  emoji: string;
  color: string;
}

export const SOUNDS: Sound[] = [
  {
    id: 'fart',
    name: 'The Classic',
    emoji: '💨',
    url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_276ef507f3.mp3',
    color: 'bg-[#FF7A00]'
  },
  {
    id: 'airhorn',
    name: 'Air Horn',
    emoji: '📢',
    url: 'https://cdn.pixabay.com/audio/2022/03/24/audio_338600cd95.mp3',
    color: 'bg-[#00D1FF]'
  },
  {
    id: 'scream',
    name: 'Wilhelm',
    emoji: '😱',
    url: 'https://cdn.pixabay.com/audio/2024/09/14/audio_49454ddf84.mp3',
    color: 'bg-[#7000FF]'
  },
  {
    id: 'laugh',
    name: 'Evil Laugh',
    emoji: '😈',
    url: 'https://www.soundjay.com/human/sounds/laugh-evil-1.mp3',
    color: 'bg-[#ADFF00]'
  },
  {
    id: 'boo',
    name: 'Boooo!',
    emoji: '👎',
    url: 'https://www.soundjay.com/human/sounds/crowd-boo-1.mp3',
    color: 'bg-[#00FFA3]'
  },
  {
    id: 'success',
    name: 'Victory!',
    emoji: '🎉',
    url: 'https://www.soundjay.com/misc/sounds/bell-ring-01.mp3',
    color: 'bg-[#FF00D6]'
  },
  {
    id: 'grandpa',
    name: 'Tired Grandpa',
    emoji: '👴',
    url: 'https://www.myinstants.com/media/sounds/im-tired-of-this-grandpa.mp3',
    color: 'bg-[#FFE000]'
  }
];
