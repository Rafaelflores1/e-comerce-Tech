import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../service/auth.service';

export const moderadorGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const role = authService.getRole();
  if (role === 'moderator' || role === 'admin') {
    return true;
  } else {
    router.navigate(['/home']);
    return false;
  }
};
