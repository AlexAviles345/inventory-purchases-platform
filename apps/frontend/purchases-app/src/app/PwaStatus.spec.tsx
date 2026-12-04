import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PwaStatus } from '@/app/PwaStatus';

describe('estado PWA', () => {
  it('avisa cuando el navegador queda sin conexión', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<PwaStatus />);
    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión');
  });
});
