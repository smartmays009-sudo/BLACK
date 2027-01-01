export type Category = 
  | 'chaussures' 
  | 'pantalons' 
  | 't-shirts' 
  | 'robes' 
  | 'vestes' 
  | 'accessoires' 
  | 'autres';

export interface UserProfile {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  photoURL: string;
  bio: string;
  followers: string[]; // array of uids
  following: string[]; // array of uids
  isAdmin?: boolean;
  blockedUsers?: string[]; // array of uids
  createdAt: number;
}

export interface Post {
  id: string;
  userId: string;
  username: string;
  userPhotoURL: string;
  title: string;
  description: string;
  price: number;
  category: Category;
  images: string[];
  likes: string[]; // array of uids
  favorites: string[]; // array of uids
  createdAt: number;
  reported?: boolean;
  reportReason?: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userPhotoURL: string;
  text: string;
  createdAt: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  text: string;
  imageUrl?: string;
  createdAt: number;
  read: boolean;
}

export interface Conversation {
  id: string;
  participants: string[]; // [uid1, uid2]
  participantData: {
    [uid: string]: {
      username: string;
      photoURL: string;
    };
  };
  lastMessage: string;
  lastMessageTimestamp: number;
  unreadCount: {
    [uid: string]: number;
  };
}

export interface NotificationItem {
  id: string;
  userId: string; // recipient
  actorId: string;
  actorName: string;
  actorPhotoURL: string;
  type: 'like' | 'comment' | 'follow' | 'message';
  postId?: string;
  text: string;
  read: boolean;
  createdAt: number;
}
