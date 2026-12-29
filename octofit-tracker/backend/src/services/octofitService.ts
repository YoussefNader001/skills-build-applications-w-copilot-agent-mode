import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw httpError('Invalid activity input', 400);
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw httpError('Invalid activity input', 400);
  }
  if (
    !mongoose.isObjectIdOrHexString(userId)
    || !mongoose.isObjectIdOrHexString(teamId)
  ) {
    throw httpError('Invalid user or team ID', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user) throw httpError('User not found', 404);
  if (!team) throw httpError('Team not found', 404);

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw httpError('Invalid team input', 400);
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw httpError('Team name is required', 400);
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw httpError('Team mascot is required', 400);
  }

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members)) {
      throw httpError('Invalid team members', 400);
    }
    if (!members.every((member) => typeof member === 'string' && mongoose.isObjectIdOrHexString(member))) {
      throw httpError('Invalid team member ID', 400);
    }
    memberIds = await Promise.all(members.map(async (member) => {
      const user = await User.findById(member).lean();
      if (!user) throw httpError('Team member not found', 404);
      return user._id;
    }));
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
  ]);

  const teamIds = totals.map((entry) => entry._id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw httpError('Invalid user email', 400);
  }

  const user = await User.findOne({ email: userEmail.trim() }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const matchingFocus = recentActivity?.type ?? user.fitnessGoal;
  const focus = typeof matchingFocus === 'string' && matchingFocus.trim().length > 0
    ? matchingFocus.trim()
    : 'mobility';

  let suggestions = await Workout.find({ focus }).lean();
  if (suggestions.length === 0) {
    suggestions = await Workout.find({ focus: user.fitnessGoal }).lean();
  }
  if (suggestions.length === 0) {
    suggestions = await Workout.find().lean();
  }

  const reason = recentActivity?.type
    ? `Matches your recent ${recentActivity.type} activity`
    : `Matches your ${user.fitnessGoal} fitness goal`;

  return suggestions.map((suggestion) => ({ ...suggestion, reason }));
}

export { User };
