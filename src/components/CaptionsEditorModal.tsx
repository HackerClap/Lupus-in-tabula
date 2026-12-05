import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_CAPTIONS, ROLE_ORDER, ROLES } from '../data/roles';
import { CustomCaptions, RoleId } from '../types/game';

interface CaptionsEditorModalProps {
  isOpen: boolean;
  captions: CustomCaptions;
  onChange: (next: CustomCaptions) => void;
  onClose: () => void;
}

export const CaptionsEditorModal: React.FC<CaptionsEditorModalProps> = ({
  isOpen,
  captions,
  onChange,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleReset = () => {
    onChange({
      ...DEFAULT_CAPTIONS,
      roleScripts: {},
      rolePowerOverrides: {},
    });
  };

  const setRoleScript = (roleId: RoleId, val: string) => {
    onChange({
      ...captions,
      roleScripts: {
        ...captions.roleScripts,
        [roleId]: val,
      },
    });
  };

  const setRolePower = (roleId: RoleId, val: string) => {
    onChange({
      ...captions,
      rolePowerOverrides: {
        ...captions.rolePowerOverrides,
        [roleId]: val,
      },
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div>
            <h2>Didascalie & Poteri</h2>
            <small className="muted">Personalizza i testi letti dal Master e le carte</small>
          </div>
          <div className="row gap-xs">
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
              <RotateCcw size={14} /> Default
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="modal-body stack-md">
          <div className="stack-sm">
            <label className="field-label">Apertura Notte</label>
            <textarea
              className="textarea"
              rows={2}
              value={captions.nightOpen}
              onChange={(e) => onChange({ ...captions, nightOpen: e.target.value })}
            />

            <label className="field-label">Chiusura Notte</label>
            <textarea
              className="textarea"
              rows={2}
              value={captions.nightClose}
              onChange={(e) => onChange({ ...captions, nightClose: e.target.value })}
            />

            <label className="field-label">Alba / Giorno</label>
            <textarea
              className="textarea"
              rows={2}
              value={captions.dayDawn}
              onChange={(e) => onChange({ ...captions, dayDawn: e.target.value })}
            />

            <label className="field-label">Votazione Rogo</label>
            <textarea
              className="textarea"
              rows={2}
              value={captions.dayVote}
              onChange={(e) => onChange({ ...captions, dayVote: e.target.value })}
            />
          </div>

          <div className="divider-top stack-md">
            <h3>Personaggi (Didascalie notturne & Poteri)</h3>
            {ROLE_ORDER.map((rId) => {
              const role = ROLES[rId];
              return (
                <div key={rId} className="card-inset stack-xs">
                  <strong>
                    {role.emoji} {role.name}
                  </strong>
                  {role.wakesAtNight && (
                    <>
                      <label className="muted-xs">Didascalia chiamata notturna:</label>
                      <textarea
                        className="textarea"
                        rows={2}
                        value={captions.roleScripts[rId] ?? role.nightScript}
                        onChange={(e) => setRoleScript(rId, e.target.value)}
                      />
                    </>
                  )}
                  <label className="muted-xs">Descrizione potere sulla carta:</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={captions.rolePowerOverrides[rId] ?? role.powerDesc}
                    onChange={(e) => setRolePower(rId, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
