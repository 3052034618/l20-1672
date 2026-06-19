import { useMemo } from 'react'
import type { ImportPreviewResult } from '../../types'

interface ImportPreviewProps {
  preview: ImportPreviewResult
  onConfirm: () => void
  onCancel: () => void
}

export default function ImportPreview({ preview, onConfirm, onCancel }: ImportPreviewProps) {
  const canImport = useMemo(() => {
    return preview.validRows > 0
  }, [preview])

  const detectedFieldLabels: Record<string, string> = {
    couponCode: '券码',
    workName: '作品名称',
    chapter: '章节',
    channel: '渠道',
    claimedAt: '领取时间',
    readAt: '阅读时间',
    userId: '用户ID',
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal import-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>导入预览确认</h3>
          <button className="modal-close" onClick={onCancel}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="preview-file-info">
            <span className="file-icon">📄</span>
            <div>
              <div className="file-name">{preview.fileName}</div>
              <div className="file-meta">
                共 {preview.totalRows} 行数据，可有效导入 {preview.validRows} 行
              </div>
            </div>
          </div>

          <div className="preview-stats">
            <div className="preview-stat-item success">
              <div className="preview-stat-value">{preview.validRows}</div>
              <div className="preview-stat-label">有效行数</div>
            </div>
            <div className="preview-stat-item warning">
              <div className="preview-stat-value">{preview.duplicateInFile.length}</div>
              <div className="preview-stat-label">文件内重复</div>
            </div>
            <div className="preview-stat-item danger">
              <div className="preview-stat-value">{preview.duplicateInSystem.length}</div>
              <div className="preview-stat-label">系统内重复</div>
            </div>
            <div className="preview-stat-item info">
              <div className="preview-stat-value">
                {preview.totalRows - preview.validRows}
              </div>
              <div className="preview-stat-label">将被跳过</div>
            </div>
          </div>

          {preview.missingFields.length > 0 && (
            <div className="preview-alert danger">
              <div className="alert-title">⚠️ 缺失必要字段</div>
              <div className="alert-content">
                以下字段未在文件中找到，相关数据可能不完整：
                <ul>
                  {preview.missingFields.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {Object.keys(preview.emptyFields).length > 0 && (
            <div className="preview-alert warning">
              <div className="alert-title">⚠️ 存在空值字段</div>
              <div className="alert-content">
                以下字段存在空值记录：
                <ul>
                  {Object.entries(preview.emptyFields).map(([field, count]) => (
                    <li key={field}>
                      {field}：{count} 条空记录
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="preview-section">
            <h4>识别到的字段映射</h4>
            <div className="field-mapping-list">
              {Object.entries(preview.fieldMapping).length > 0 ? (
                Object.entries(preview.fieldMapping).map(([source, target]) => (
                  <div key={source} className="field-mapping-item">
                    <span className="field-source">{source}</span>
                    <span className="field-arrow">→</span>
                    <span className="field-target">{detectedFieldLabels[target] || target}</span>
                  </div>
                ))
              ) : (
                <div className="empty-mapping">未识别到可映射字段</div>
              )}
            </div>
          </div>

          {preview.duplicateInFile.length > 0 && (
            <div className="preview-section">
              <h4>文件内重复券码（示例前10条）</h4>
              <div className="duplicate-list">
                {preview.duplicateInFile.slice(0, 10).map((code) => (
                  <span key={code} className="duplicate-code">
                    {code}
                  </span>
                ))}
                {preview.duplicateInFile.length > 10 && (
                  <span className="duplicate-more">
                    ...等 {preview.duplicateInFile.length} 条
                  </span>
                )}
              </div>
            </div>
          )}

          {preview.duplicateInSystem.length > 0 && (
            <div className="preview-section">
              <h4>与系统已有重复的券码（示例前10条）</h4>
              <div className="duplicate-list">
                {preview.duplicateInSystem.slice(0, 10).map((code) => (
                  <span key={code} className="duplicate-code">
                    {code}
                  </span>
                ))}
                {preview.duplicateInSystem.length > 10 && (
                  <span className="duplicate-more">
                    ...等 {preview.duplicateInSystem.length} 条
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="preview-section">
            <h4>数据预览（前5条）</h4>
            <div className="sample-table-wrapper">
              <table className="sample-table">
                <thead>
                  <tr>
                    <th>券码</th>
                    <th>章节</th>
                    <th>渠道</th>
                    <th>用户ID</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.parsedData.slice(0, 5).map((row, idx) => (
                    <tr key={idx}>
                      <td className="coupon-code">{row.couponCode}</td>
                      <td>{row.chapter || '-'}</td>
                      <td>{row.channel || '-'}</td>
                      <td>{row.userId || '-'}</td>
                      <td>
                        {row.isDuplicate ? (
                          <span className="status-tag status-warning">重复</span>
                        ) : row.couponCode && row.chapter && row.channel ? (
                          <span className="status-tag status-success">有效</span>
                        ) : (
                          <span className="status-tag status-danger">缺失字段</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="preview-tip">
            <strong>导入提示：</strong>
            <ul>
              <li>重复券码将被标记为"待复核"，需人工确认是否纳入结算</li>
              <li>缺失关键字段的记录将被跳过，不会写入系统</li>
              <li>导入完成后可在核验窗口进行复核筛选</li>
            </ul>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={!canImport}
          >
            确认导入 {preview.validRows} 条
          </button>
        </div>
      </div>
    </div>
  )
}
