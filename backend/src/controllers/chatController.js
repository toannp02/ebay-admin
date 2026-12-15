const { User, Message, Conversation } = require('../models');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const formatConversation = (conv, userId) => {
  const validParticipants = (conv.participants || []).filter(Boolean);
  const otherParticipant = validParticipants.find(
    p => p._id.toString() !== userId.toString()
  ) || { _id: null, username: 'Người dùng đã xóa', fullname: 'Người dùng đã xóa', avatarURL: '' };

  let unread = 0;
  if (conv.unreadCount && typeof conv.unreadCount.get === 'function') {
    unread = conv.unreadCount.get(userId.toString()) || 0;
  } else if (conv.unreadCount && typeof conv.unreadCount === 'object') {
    unread = conv.unreadCount[userId.toString()] || 0;
  }

  return {
    _id: conv._id,
    participant: otherParticipant,
    lastMessage: conv.lastMessage || null,
    unreadCount: unread,
    updatedAt: conv.updatedAt
  };
};

/**
 * Get all conversations for the current user
 */
const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const conversations = await Conversation.find({
      participants: userId
    })
    .populate({
      path: 'participants',
      select: 'username fullname avatarURL'
    })
    .populate({
      path: 'lastMessage',
      select: 'content createdAt sender'
    })
    .sort({ updatedAt: -1 });
    
    // Format response to include participant details (excluding current user)
    const formattedConversations = conversations.map(conv => formatConversation(conv, userId));
    
    return res.status(200).json({
      success: true,
      conversations: formattedConversations
    });
  } catch (error) {
    logger.error('Error fetching conversations:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching conversations'
    });
  }
};

/**
 * Get all messages for a specific conversation
 */
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    
    // Check if conversation exists and user is a participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }
    
    const isParticipant = (conversation.participants || []).some(
      p => p && p.toString() === userId.toString()
    );
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this conversation'
      });
    }
    
    // Get messages paginated
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const messages = await Message.find({
      conversationId
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate({
      path: 'sender',
      select: 'username fullname avatarURL'
    });
    
    // Mark messages as read
    await Message.updateMany(
      { 
        conversationId,
        recipient: userId,
        read: false
      },
      { read: true }
    );
    
    // Reset unread count for this user
    conversation.unreadCount.set(userId.toString(), 0);
    await conversation.save();
    
    return res.status(200).json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    logger.error('Error fetching messages:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching messages'
    });
  }
};

/**
 * Find or create a conversation with another user
 */
const findOrCreateConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { recipientId } = req.params;
    
    // Validate recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient user not found'
      });
    }
    
    // Find existing conversation
    const conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] }
    })
    .populate({
      path: 'participants',
      select: 'username fullname avatarURL'
    })
    .populate({
      path: 'lastMessage',
      select: 'content createdAt sender'
    });
    
    if (conversation) {
      return res.status(200).json({
        success: true,
        conversation: formatConversation(conversation, userId)
      });
    }
    
    // Create new conversation
    const newConversation = await Conversation.create({
      participants: [userId, recipientId],
      unreadCount: new Map([[recipientId, 0], [userId, 0]])
    });
    
    await newConversation.populate({
      path: 'participants',
      select: 'username fullname avatarURL'
    });
    
    return res.status(201).json({
      success: true,
      conversation: formatConversation(newConversation, userId)
    });
  } catch (error) {
    logger.error('Error creating conversation:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating conversation'
    });
  }
};

module.exports = {
  getConversations,
  getMessages,
  findOrCreateConversation
}; 