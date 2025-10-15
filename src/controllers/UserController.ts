import { Body, Controller, Delete, Get, Middlewares, Post, Put, Request, Route, Tags, Path, Query } from 'tsoa';
import type { Request as ExRequest } from 'express';
import { UserModel, UserDocument } from '../models/User.js';
import { requestLogger } from '../middleware/exampleMiddleware.js';

// Request interfaces
interface CreateUserRequest {
  email: string;
  name: string;
}

interface UpdateUserRequest {
  name?: string;
  email?: string;
}

interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
}

// Response interfaces
interface UserResponse {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

interface UserListResponse {
  users: UserResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface CreateUserResponse {
  message: string;
  user: UserResponse;
}

interface UpdateUserResponse {
  message: string;
  user: UserResponse;
}

interface DeleteUserResponse {
  message: string;
}

@Route('users')
@Tags('Users')
export class UserController extends Controller {
  
  /**
   * Create a new user
   */
  @Post('/')
  @Middlewares([requestLogger])
  public async createUser(
    @Request() _req: ExRequest,
    @Body() body: CreateUserRequest,
  ): Promise<any> {
    try {
      // Check if user with email already exists
      const existingUser = await UserModel.findOne({ email: body.email });
      if (existingUser) {
        this.setStatus(409);
        throw new Error('User with this email already exists');
      }

      // Create new user
      const newUser = new UserModel({
        email: body.email,
        name: body.name,
      });

      const savedUser = await newUser.save();

      const userResponse: UserResponse = {
        id: (savedUser._id as any).toString(),
        email: savedUser.email,
        name: savedUser.name,
        createdAt: savedUser.createdAt,
        updatedAt: savedUser.updatedAt,
      };

      this.setStatus(201);
      return {
        message: 'User created successfully',
        user: userResponse,
      };
    } catch (error: any) {
      this.setStatus(400);
      throw new Error(error.message || 'Failed to create user');
    }
  }

  /**
   * Get all users with pagination and search
   */
  @Get('/')
  @Middlewares([requestLogger])
  public async getUsers(
    @Request() _req: ExRequest,
    @Query() page: number = 1,
    @Query() limit: number = 10,
    @Query() search?: string,
  ): Promise<UserListResponse> {
    try {
      const skip = (page - 1) * limit;
      
      // Build search query
      let query: any = {};
      if (search) {
        query = {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
          ],
        };
      }

      // Get users with pagination
      const [users, total] = await Promise.all([
        UserModel.find(query)
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        UserModel.countDocuments(query),
      ]);

      const userResponses: UserResponse[] = users.map((user) => ({
        id: (user._id as any).toString(),
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }));

      const totalPages = Math.ceil(total / limit);

      return {
        users: userResponses,
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error: any) {
      this.setStatus(500);
      throw new Error('Failed to fetch users');
    }
  }

  /**
   * Get user by ID
   */
  @Get('/{userId}')
  @Middlewares([requestLogger])
  public async getUserById(
    @Request() _req: ExRequest,
    @Path() userId: string,
  ): Promise<UserResponse> {
    try {
      const user = await UserModel.findById(userId);
      if (!user) {
        this.setStatus(404);
        throw new Error('User not found');
      }

      return {
        id: (user._id as any).toString(),
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error: any) {
      if (error.message === 'User not found') {
        this.setStatus(404);
        throw error;
      }
      this.setStatus(400);
      throw new Error('Invalid user ID format');
    }
  }

  /**
   * Update user by ID
   */
  @Put('/{userId}')
  @Middlewares([requestLogger])
  public async updateUser(
    @Request() _req: ExRequest,
    @Path() userId: string,
    @Body() body: UpdateUserRequest,
  ): Promise<UpdateUserResponse> {
    try {
      // Check if user exists
      const existingUser = await UserModel.findById(userId);
      if (!existingUser) {
        this.setStatus(404);
        throw new Error('User not found');
      }

      // Check if email is being updated and if it already exists
      if (body.email && body.email !== existingUser.email) {
        const emailExists = await UserModel.findOne({ 
          email: body.email, 
          _id: { $ne: userId } 
        });
        if (emailExists) {
          this.setStatus(409);
          throw new Error('Email already exists for another user');
        }
      }

      // Update user
      const updatedUser = await UserModel.findByIdAndUpdate(
        userId,
        { $set: body },
        { new: true, runValidators: true }
      );

      if (!updatedUser) {
        this.setStatus(404);
        throw new Error('User not found');
      }

      const userResponse: UserResponse = {
        id: (updatedUser._id as any).toString(),
        email: updatedUser.email,
        name: updatedUser.name,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt,
      };

      return {
        message: 'User updated successfully',
        user: userResponse,
      };
    } catch (error: any) {
      if (error.message === 'User not found' || error.message === 'Email already exists for another user') {
        this.setStatus(409);
        throw error;
      }
      this.setStatus(400);
      throw new Error(error.message || 'Failed to update user');
    }
  }

  /**
   * Delete user by ID
   */
  @Delete('/{userId}')
  @Middlewares([requestLogger])
  public async deleteUser(
    @Request() _req: ExRequest,
    @Path() userId: string,
  ): Promise<DeleteUserResponse> {
    try {
      const deletedUser = await UserModel.findByIdAndDelete(userId);
      if (!deletedUser) {
        this.setStatus(404);
        throw new Error('User not found');
      }

      return {
        message: 'User deleted successfully',
      };
    } catch (error: any) {
      if (error.message === 'User not found') {
        this.setStatus(404);
        throw error;
      }
      this.setStatus(400);
      throw new Error('Invalid user ID format');
    }
  }

  /**
   * Get user by email
   */
  @Get('/email/{email}')
  @Middlewares([requestLogger])
  public async getUserByEmail(
    @Request() _req: ExRequest,
    @Path() email: string,
  ): Promise<UserResponse> {
    try {
      const user = await UserModel.findOne({ email });
      if (!user) {
        this.setStatus(404);
        throw new Error('User not found');
      }

      return {
        id: (user._id as any).toString(),
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    } catch (error: any) {
      if (error.message === 'User not found') {
        this.setStatus(404);
        throw error;
      }
      this.setStatus(500);
      throw new Error('Failed to fetch user by email');
    }
  }
}
