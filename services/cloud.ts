import { LinkItem, ProcessingItem } from "../types";

export interface CloudLoadResult {
  links: LinkItem[];
  queue: ProcessingItem[];
}

export const syncToCloud = async (
  scriptUrl: string, 
  action: 'load' | 'sync_batch' | 'delete' | 'update', 
  payload?: {
    newLinks?: LinkItem[],
    newQueue?: ProcessingItem[],
    completedIds?: string[],
    deletedId?: string,
    updatedItem?: LinkItem
  }
): Promise<CloudLoadResult | { status: string }> => {
  
  try {
    if (action === 'load') {
      const url = new URL(scriptUrl);
      url.searchParams.append('action', 'load');
      
      const response = await fetch(url.toString(), {
        method: 'GET',
        mode: 'cors',
        redirect: 'follow'
      });

      if (!response.ok) {
        throw new Error(`雲端載入失敗: ${response.statusText}`);
      }

      const rawData = await response.json();
      if (rawData.status === 'error') throw new Error(rawData.message);
      return rawData;
    }

    const body = JSON.stringify({
      action,
      ...payload
    });

    const response = await fetch(scriptUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: body,
    });

    if (!response.ok) {
      throw new Error(`雲端同步失敗: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`[Cloud] ${action} 同步回應:`, data);
    
    // 如果 GAS 回傳 status: 'error'，則拋出錯誤讓 App.tsx 的 catch 區塊處理
    if (data.status === 'error') {
      throw new Error(data.message || '未知雲端錯誤');
    }
    
    return data;
  } catch (error) {
    console.error(`Cloud Sync Service Error (${action}):`, error);
    throw error;
  }
};