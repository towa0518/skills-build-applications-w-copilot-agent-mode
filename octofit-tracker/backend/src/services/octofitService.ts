import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid activity');
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (!isNonEmptyString(userId) || !mongoose.isValidObjectId(userId)
    || !isNonEmptyString(teamId) || !mongoose.isValidObjectId(teamId)) {
    throw httpError(400, 'Valid userId and teamId are required');
  }
  if (!isNonEmptyString(type) || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'A valid activity type and positive minutes are required');
  }
  const [user, team] = await Promise.all([User.findById(userId).lean(), Team.findById(teamId).lean()]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');
  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Invalid team');
  const { name, mascot, members } = input as Record<string, unknown>;
  if (!isNonEmptyString(name)) throw httpError(400, 'Team name is required');
  if (!isNonEmptyString(mascot)) throw httpError(400, 'Team mascot is required');
  const memberIds = Array.isArray(members)
    ? members.filter((member): member is string => isNonEmptyString(member) && mongoose.isValidObjectId(member))
    : [];
  if (Array.isArray(members) && memberIds.length !== members.length) {
    throw httpError(400, 'Team members must contain valid user IDs');
  }
  const existingMembers = memberIds.length ? await User.countDocuments({ _id: { $in: memberIds } }) : 0;
  if (existingMembers !== memberIds.length) throw httpError(400, 'Every team member must be an existing user');
  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, activities] = await Promise.all([Team.find().lean(), Activity.find().lean()]);
  const totals = new Map<string, number>();
  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totals.get(team._id.toString()) ?? 0 }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (!isNonEmptyString(userEmail)) throw httpError(400, 'A user email is required');
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean();
  const activityCounts = new Map<string, number>();
  for (const activity of recentActivities) {
    activityCounts.set(activity.type, (activityCounts.get(activity.type) ?? 0) + 1);
  }
  const recentType = [...activityCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  const workouts = await Workout.find().lean();
  const goal = user.fitnessGoal.toLowerCase();
  const focus = goal || recentType;
  let workout = workouts.find((item) => item.focus.toLowerCase() === focus);
  if (!workout && recentType) workout = workouts.find((item) => item.focus.toLowerCase() === recentType);
  workout = workout ?? workouts[0];
  if (!workout) return [];

  const reason = recentType
    ? `Matched from your recent ${recentType} activity and ${goal} goal.`
    : `Matched to your ${goal} fitness goal.`;
  return [{ ...workout, reason }];
}

export { User };
