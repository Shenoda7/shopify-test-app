import React, {useState} from 'react';
import {TitleBar, Modal} from "@shopify/app-bridge-react";
import {useTranslation} from "react-i18next";
import {useQuery} from "react-query";
import {DeleteIcon} from '@shopify/polaris-icons';

import {
    IndexTable,
    useIndexResourceState,
    Text,
    Badge,
    Page,
    InlineStack,
    Box, DataTable, Card, Button, SkeletonBodyText, SkeletonDisplayText, Select
} from '@shopify/polaris';

function Products() {
    const [cursorHistory, setCursorHistory] = useState([]);
    const [productIdToDelete, setProductIdToDelete] = useState(null);
    const currentCursor = cursorHistory[cursorHistory.length - 1] || null;
    const [limit, setLimit] = useState(10);
    const {
        data,
        isFetching,
        refetch: refetchProducts,
        isLoading: isLoading,
    } = useQuery({
        queryKey: ["products", currentCursor, limit],
        queryFn: async () => {
            let url = `/api/list?limit=${limit}`;
            if (currentCursor) url += `&cursor=${currentCursor}`;

            const response = await fetch(url);
            return await response.json();
        },
        keepPreviousData: true,
        refetchOnWindowFocus: false,
    });

    const products = data?.products ?? [];
    const hasNextPage = data?.nextPage ?? false;
    const nextCursor = data?.cursor ?? null;
    // console.log(products);
    const {
        selectedResources,
        allResourcesSelected,
        handleSelectionChange
    } = useIndexResourceState(products);

    const confirmDelete = async () => {
        if (!productIdToDelete) return;
        try {
            const response = await fetch(`/api/delete`, {
                method: "DELETE",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({id: productIdToDelete})
            });
            if (response.ok) {
                refetchProducts();
            }
        } catch (e) {
            console.error('connection err', e);
        } finally {
            setProductIdToDelete(null);
        }
    }

    const handleBulkDelete = async (ids) => {
        console.log(ids);
        try {
            const response = await fetch('/api/bulk-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids }),
            });
            if (response.ok) {
                refetchProducts(); // Refresh the list
                handleSelectionChange('none');
            }
        } catch (e) {
            console.error("Bulk delete failed", e);
        }
    };


    const rowMarkup = products.map(
        (
            {id, title, price},
            index,
        ) => (
            <IndexTable.Row
                id={id}
                key={id}
                selected={selectedResources.includes(id)}
                position={index}
            >
                <IndexTable.Cell>
                    <Text variant="bodyMd" fontWeight="bold" as="span">
                        {title}
                    </Text>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    <Badge as="span">
                        ${price}
                    </Badge>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    <Button
                        tone="critical"
                        variant="tertiary"
                        onClick={(e) => {
                            e.stopPropagation();
                            setProductIdToDelete(id);
                        }}
                        accessibilityLabel={`Delete ${title}`}
                    >
                        Delete
                    </Button>
                </IndexTable.Cell>
            </IndexTable.Row>
        ),
    );

    const skeletonRows = Array.from({length: 10}).map((_, index) => (
        <IndexTable.Row id={`skeleton-${index}`} key={`skeleton-${index}`} position={index}>
            <IndexTable.Cell>
                <SkeletonBodyText lines={1}/>
            </IndexTable.Cell>
            <IndexTable.Cell>
                <SkeletonBodyText lines={1}/>
            </IndexTable.Cell>
            <IndexTable.Cell>
                <SkeletonBodyText lines={1}/>
            </IndexTable.Cell>
        </IndexTable.Row>
    ));

    const limitOptions = [
        {label: '5', value: '5'},
        {label: '10', value: '10'},
        {label: '15', value: '15'},
    ];

    const handleLimitChange = (value) => {
        setLimit(Number(value));
        setCursorHistory([]); // Reset pagination when limit changes
    };

    const bulkActions = [
        {
            icon: DeleteIcon,
            destructive: true,
            content: 'Delete orders',
            onAction: () => handleBulkDelete(selectedResources),
        },
    ];

    return (
        <Page
            title="Products"
            primaryAction={
                    <Select
                        label="Items per page"
                        labelInline
                        options={limitOptions}
                        onChange={handleLimitChange}
                        value={limit.toString()}
                    />}
        >
            <Card>
                <IndexTable
                    itemCount={isFetching ? limit : products.length}
                    selectedItemsCount={
                        allResourcesSelected ? 'All' : selectedResources.length
                    }
                    onSelectionChange={handleSelectionChange}

                    headings={[
                        {title: 'Order'},
                        {title: 'Price'},
                        {title: 'Actions'},
                    ]}
                    pagination={{
                        hasNext: hasNextPage,
                        onNext: () => {
                            setCursorHistory((prev) => [...prev, nextCursor]);
                        },
                        hasPrevious: cursorHistory.length > 0,
                        onPrevious: () => {
                            setCursorHistory((prev) => prev.slice(0, -1));
                        },
                    }}
                    promotedBulkActions={bulkActions}
                >
                    {isFetching ? skeletonRows : rowMarkup}
                </IndexTable>
            </Card>

            <Modal
                id="delete-confirm-modal"
                open={productIdToDelete !== null}
                onHide={() => setProductIdToDelete(null)}
            >
                <Box padding="400">
                    <Text as="p">
                        Are you sure you want to delete this product? This action cannot be undone.
                    </Text>
                </Box>
                <TitleBar title="Delete Product?">
                    <button
                        variant="primary"
                        tone="critical"
                        onClick={confirmDelete}
                    >
                        Delete
                    </button>
                    <button onClick={() => setProductIdToDelete(null)}>
                        Cancel
                    </button>
                </TitleBar>
            </Modal>
        </Page>
    );
}

export default Products;
