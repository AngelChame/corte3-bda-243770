import { Request, Response, NextFunction } from 'express';
const VALID_ROLES = ['veterinario', 'recepcion', 'administrador'] as const;
type UserRole = typeof VALID_ROLES[number];
declare global {
  namespace Express {
    interface Request {
      userRole: UserRole;
      vetId: number | null;
    }
  }
}
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed Authorization header' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  let decoded: string;
  try {
    decoded = Buffer.from(token, 'base64').toString('utf8');
  } catch {
    res.status(401).json({ error: 'Invalid token encoding' });
    return;
  }
  const colonIndex = decoded.indexOf(':');
  if (colonIndex === -1) {
    res.status(401).json({ error: 'Invalid token format' });
    return;
  }
  const role = decoded.slice(0, colonIndex) as UserRole;
  const vetIdRaw = decoded.slice(colonIndex + 1);
  if (!VALID_ROLES.includes(role)) {
    res.status(401).json({ error: `Invalid role: ${role}` });
    return;
  }
  if (role === 'veterinario') {
    const vetId = parseInt(vetIdRaw, 10);
    if (!vetIdRaw || isNaN(vetId) || vetId <= 0) {
      res.status(401).json({ error: 'veterinario role requires a valid vet_id in token' });
      return;
    }
    req.userRole = role;
    req.vetId = vetId;
  } else {
    req.userRole = role;
    req.vetId = null;
  }
  next();
}
