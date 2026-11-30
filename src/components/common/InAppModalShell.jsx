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
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3.5,
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 20px rgba(27,94,32,0.1)',
          bgcolor: '#fafbf9',
          ...inlineSx,
        }}
      >
        {children}
      </Paper>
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
