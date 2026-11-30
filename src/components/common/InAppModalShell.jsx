import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Paper,
  Box,
} from '@mui/material';

/**
 * Shared wrapper for components that render both as a modal Dialog
 * and as a dedicated inline in-app route view.
 */
export const getModalWrappers = (inline) => ({
  HeaderWrap: inline ? Box : DialogTitle,
  ContentWrap: inline ? Box : DialogContent,
  ActionsWrap: inline ? Box : DialogActions,
});

const INLINE_MAX_WIDTH = {
  xs: 640,
  sm: 900,
  md: 1100,
  lg: 1320,
};

export const InAppModalShell = ({
  inline = false,
  open = true,
  onClose = () => {},
  maxWidth = 'sm',
  fullWidth = true,
  paperSx = {},
  inlineSx = {},
  children,
}) => {
  if (inline) {
    return (
      <Box
        className="fade-in"
        sx={{
          width: '100%',
          maxWidth: INLINE_MAX_WIDTH[maxWidth] || 1100,
          mx: 'auto',
          pb: 2,
          ...inlineSx,
        }}
      >
        {children}
      </Box>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth={fullWidth}
      maxWidth={maxWidth}
      PaperProps={{
        sx: {
          borderRadius: 3.5,
          overflow: 'hidden',
          ...paperSx,
        },
      }}
    >
      {children}
    </Dialog>
  );
};
