# AI Builder - Chatbot Management Platform

## Overview

AI Builder is a full-stack web application for creating, managing, and interacting with AI-powered chatbots. The platform provides an intuitive interface for users to build custom chatbots with specific personas, tasks, and instructions, then engage in conversations through a chat interface. Built with modern web technologies, it offers a comprehensive solution for chatbot management with real-time messaging capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application is built using **React 18** with **TypeScript** and follows a component-based architecture. Key architectural decisions include:

- **Routing**: Uses Wouter for lightweight client-side routing, providing navigation between dashboard and chat interfaces
- **State Management**: Leverages TanStack Query (React Query) for server state management, caching, and synchronization
- **UI Framework**: Implements shadcn/ui component library built on Radix UI primitives with Tailwind CSS for styling
- **Form Handling**: Uses React Hook Form with Zod validation for type-safe form management
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
The server-side follows a **RESTful API** design pattern built with **Express.js** and **TypeScript**:

- **API Structure**: RESTful endpoints for CRUD operations on chatbots, conversations, and messages
- **Data Validation**: Zod schemas ensure type safety between client and server
- **Storage Abstraction**: Interface-based storage layer supporting both in-memory and database implementations
- **AI Integration**: OpenAI API integration for chat completions with support for multiple models including GPT-5

### Data Storage Solutions
The application uses a flexible storage architecture:

- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Connection**: Uses connection pooling with @neondatabase/serverless driver

### Database Schema Design
The system employs a relational data model with four main entities:

- **Users**: Authentication and user management
- **Chatbots**: Core chatbot configuration (persona, tasks, instructions, model selection)
- **Conversations**: Chat sessions linked to specific chatbots
- **Messages**: Individual messages within conversations with role-based content (user/assistant)

### Authentication & Authorization
Currently implements a basic user system with:

- **User Storage**: Username/password based authentication
- **Session Management**: Express session handling with PostgreSQL session store
- **Future Enhancement**: Designed to support OAuth and advanced authorization patterns

### File Upload & Storage
Integrated object storage capabilities:

- **Google Cloud Storage**: For file attachments and media storage
- **Access Control**: Custom ACL system for object-level permissions
- **Upload Interface**: Uppy-based file upload component with progress tracking
- **Replit Integration**: Uses Replit's sidecar service for cloud storage authentication

## External Dependencies

### AI Services
- **OpenAI API**: Primary AI service for chat completions supporting GPT-5, GPT-4o, GPT-4 Turbo, GPT-4, and GPT-3.5 Turbo models

### Database Services
- **Neon Database**: Serverless PostgreSQL database provider for production data storage
- **Drizzle ORM**: Type-safe ORM for database operations and schema management

### Cloud Storage
- **Google Cloud Storage**: Object storage for file uploads and attachments
- **Replit Sidecar**: Authentication service for cloud storage access in Replit environment

### UI & Component Libraries
- **Radix UI**: Unstyled, accessible UI primitives for building the design system
- **shadcn/ui**: Pre-built component library based on Radix UI
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent iconography

### Development & Build Tools
- **Vite**: Build tool and development server with TypeScript support
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form state management and validation
- **Zod**: Runtime type validation and schema definition
- **Uppy**: File upload library with dashboard interface

### Additional Libraries
- **Framer Motion**: Animation library for smooth UI transitions
- **date-fns**: Date manipulation and formatting utilities
- **clsx/class-variance-authority**: Utility libraries for conditional CSS classes